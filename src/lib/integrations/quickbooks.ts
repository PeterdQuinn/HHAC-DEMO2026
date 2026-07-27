import { prisma } from '@/lib/prisma'
import { getCompany, getCompanyId } from '@/lib/tenant'

/**
 * QUICKBOOKS — SIMULATED INTEGRATION (single swap point)
 * ---------------------------------------------------------------------------
 * WHAT THIS DOES NOW: nothing leaves the building. "Connecting" flips this
 * company's `integrations` row to connected and stamps invoices as synced,
 * which un-gates Customers, Invoices and Pricebook. The data was always in our
 * own Postgres — the demo models the moment a real import would land.
 *
 * GOING REAL — replace the bodies of the three functions below and nothing
 * else in the app changes. The server actions, the UI and the gating all read
 * the same `integrations` row either way.
 *
 *   Auth      OAuth2 authorization-code flow (Intuit).
 *             Authorize  https://appcenter.intuit.com/connect/oauth2
 *             Token      https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer
 *             Store the refresh token + realmId on the Integration row
 *             (add `accessToken` / `refreshToken` / `realmId` columns) and
 *             refresh on use — Intuit refresh tokens roll every 24h.
 *   Endpoints https://quickbooks.api.intuit.com/v3/company/{realmId}/query
 *             Customer, Invoice and Item entities; write back the QuickBooks id
 *             to Customer.qbId / Invoice.qbInvoiceId / PricebookItem.qbItemId,
 *             which already exist for exactly this purpose.
 *   Sandbox   https://sandbox-quickbooks.api.intuit.com/v3/... during testing.
 *   Env vars  QUICKBOOKS_CLIENT_ID, QUICKBOOKS_CLIENT_SECRET,
 *             QUICKBOOKS_REDIRECT_URI, QUICKBOOKS_ENVIRONMENT,
 *             QUICKBOOKS_REALM_ID (see .env.example).
 *
 * Note: connect() is a single call today because there is no redirect. A real
 * build splits it into "start authorization" (returns Intuit's consent URL) and
 * "finish authorization" (handles the callback), then runs the import below.
 * ---------------------------------------------------------------------------
 */

export interface QuickBooksResult {
  ok: boolean
  connectedAt: string
  customers: number
  invoices: number
  pricebookItems: number
  accountName: string
}

/** Connect the account and pull the books in. */
export async function connectQuickBooksAccount(): Promise<QuickBooksResult> {
  const company = await getCompany()
  const companyId = company.id
  const now = new Date()
  const accountName = `${company.name} — QuickBooks Online`

  const [, , , customers, invoices, pricebookItems] = await prisma.$transaction([
    prisma.integration.upsert({
      where: { companyId_provider: { companyId, provider: 'quickbooks' } },
      update: { status: 'connected', connectedAt: now, lastSyncedAt: now, accountName },
      create: {
        companyId,
        provider: 'quickbooks',
        status: 'connected',
        connectedAt: now,
        lastSyncedAt: now,
        accountName,
      },
    }),
    // Everything that has left the building is now mirrored in QuickBooks.
    prisma.invoice.updateMany({
      where: { companyId, status: { not: 'DRAFT' } },
      data: { qbStatus: 'SYNCED' },
    }),
    // Drafts stay queued — real books don't receive an invoice until it's sent.
    prisma.invoice.updateMany({
      where: { companyId, status: 'DRAFT' },
      data: { qbStatus: 'PENDING' },
    }),
    prisma.customer.count({ where: { companyId } }),
    prisma.invoice.count({ where: { companyId } }),
    prisma.pricebookItem.count({ where: { companyId, active: true } }),
  ])

  return {
    ok: true,
    connectedAt: now.toISOString(),
    customers,
    invoices,
    pricebookItems,
    accountName,
  }
}

/** Re-run the sync — bumps the timestamp so the banner reads "just now". */
export async function syncQuickBooksAccount(): Promise<{ ok: boolean; lastSyncedAt: string }> {
  const companyId = await getCompanyId()
  const now = new Date()

  await prisma.$transaction([
    prisma.integration.updateMany({
      where: { companyId, provider: 'quickbooks' },
      data: { lastSyncedAt: now },
    }),
    prisma.invoice.updateMany({
      where: { companyId, status: { not: 'DRAFT' } },
      data: { qbStatus: 'SYNCED' },
    }),
  ])

  return { ok: true, lastSyncedAt: now.toISOString() }
}

/** Disconnect and clear the sync state. A real build also revokes the token. */
export async function disconnectQuickBooksAccount(): Promise<{ ok: boolean }> {
  const companyId = await getCompanyId()

  await prisma.$transaction([
    prisma.integration.updateMany({
      where: { companyId, provider: 'quickbooks' },
      data: { status: 'disconnected', connectedAt: null, lastSyncedAt: null, accountName: null },
    }),
    prisma.invoice.updateMany({ where: { companyId }, data: { qbStatus: 'PENDING' } }),
  ])

  return { ok: true }
}
