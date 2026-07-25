'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { getCompany, getCompanyId } from '@/lib/tenant'

/**
 * DEMO ACTION — simulated QuickBooks.
 *
 * There is no Intuit OAuth here. "Connecting" flips the integration row to
 * connected and stamps the invoices as synced, which un-gates the Customers,
 * Invoices and Pricebook views. The data was always in Postgres; the demo just
 * models the moment a real import would land.
 *
 * A production build replaces the body of these functions with Intuit's OAuth2
 * flow and their Invoice/Customer/Item endpoints. Nothing else in the app changes.
 */

export interface QuickBooksResult {
  ok: boolean
  connectedAt: string
  customers: number
  invoices: number
  pricebookItems: number
  accountName: string
}

export async function connectQuickBooks(): Promise<QuickBooksResult> {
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

  revalidatePath('/dashboard', 'layout')

  return {
    ok: true,
    connectedAt: now.toISOString(),
    customers,
    invoices,
    pricebookItems,
    accountName,
  }
}

/** Re-runs the "sync" — bumps the timestamp so the banner reads "just now". */
export async function syncQuickBooksNow(): Promise<{ ok: boolean; lastSyncedAt: string }> {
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

  revalidatePath('/dashboard', 'layout')
  return { ok: true, lastSyncedAt: now.toISOString() }
}

export async function disconnectQuickBooks(): Promise<{ ok: boolean }> {
  const companyId = await getCompanyId()

  await prisma.$transaction([
    prisma.integration.updateMany({
      where: { companyId, provider: 'quickbooks' },
      data: { status: 'disconnected', connectedAt: null, lastSyncedAt: null, accountName: null },
    }),
    prisma.invoice.updateMany({ where: { companyId }, data: { qbStatus: 'PENDING' } }),
  ])

  revalidatePath('/dashboard', 'layout')
  return { ok: true }
}
