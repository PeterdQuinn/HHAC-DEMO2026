import { cache } from 'react'
import { prisma } from '@/lib/prisma'
import { getCompanyId } from '@/lib/tenant'

export interface IntegrationState {
  provider: string
  status: string
  connected: boolean
  connectedAt: Date | null
  lastSyncedAt: Date | null
  accountName: string | null
}

const DISCONNECTED: IntegrationState = {
  provider: 'quickbooks',
  status: 'disconnected',
  connected: false,
  connectedAt: null,
  lastSyncedAt: null,
  accountName: null,
}

export const getIntegration = cache(async (provider: string): Promise<IntegrationState> => {
  const companyId = await getCompanyId()
  const row = await prisma.integration.findUnique({
    where: { companyId_provider: { companyId, provider } },
  })

  if (!row) return { ...DISCONNECTED, provider }

  return {
    provider: row.provider,
    status: row.status,
    connected: row.status === 'connected',
    connectedAt: row.connectedAt,
    lastSyncedAt: row.lastSyncedAt,
    accountName: row.accountName,
  }
})

/**
 * QuickBooks connection state. Customers, Invoices and Pricebook are gated on
 * this — they stay empty until the demo "imports" the books, which is what
 * makes the connect flow land.
 */
export const getQuickBooksState = cache(async (): Promise<IntegrationState> => {
  return getIntegration('quickbooks')
})

/** Counts shown in the QuickBooks banner and the import summary. */
export const getQuickBooksCounts = cache(async () => {
  const companyId = await getCompanyId()
  const [customers, invoices, pricebookItems, syncedInvoices] = await Promise.all([
    prisma.customer.count({ where: { companyId, source: 'quickbooks' } }),
    prisma.invoice.count({ where: { companyId } }),
    prisma.pricebookItem.count({ where: { companyId, active: true } }),
    prisma.invoice.count({ where: { companyId, qbStatus: 'SYNCED' } }),
  ])
  return { customers, invoices, pricebookItems, syncedInvoices }
})
