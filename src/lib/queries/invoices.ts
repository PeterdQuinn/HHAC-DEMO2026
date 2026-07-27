import { cache } from 'react'
import { prisma } from '@/lib/prisma'
import { getCompanyId } from '@/lib/tenant'
import {
  num,
  invoiceStatusLabel,
  qbStatusLabel,
  type InvoiceStatusLabel,
  type QBStatusLabel,
} from '@/lib/format'

export interface InvoiceRow {
  id: string
  number: string
  customerId: string
  customer: string
  jobType: string | null
  jobNumber: string | null
  tech: string | null
  amount: number
  issuedAt: string
  dueAt: string
  paidAt: string | null
  status: InvoiceStatusLabel
  qbStatus: QBStatusLabel
  /** Unpaid and past its due date, regardless of stored status. */
  overdue: boolean
  daysPastDue: number
  /** Days since issue — what the aging buckets are cut on. */
  ageDays: number
  bucket: AgingBucket | null
}

export type AgingBucket = '0-30' | '31-60' | '60+'

const DAY = 86400000

function startOfToday(): Date {
  const now = new Date()
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
}

export function bucketFor(ageDays: number): AgingBucket {
  if (ageDays <= 30) return '0-30'
  if (ageDays <= 60) return '31-60'
  return '60+'
}

export const getInvoices = cache(async (): Promise<InvoiceRow[]> => {
  const companyId = await getCompanyId()
  const today = startOfToday()

  const rows = await prisma.invoice.findMany({
    where: { companyId },
    orderBy: { issuedAt: 'desc' },
    take: 400,
    include: {
      customer: { select: { id: true, name: true } },
      technician: { select: { name: true } },
      job: { select: { number: true } },
    },
  })

  return rows.map(inv => {
    const isPaid = inv.status === 'PAID'
    const daysPastDue = Math.max(0, Math.floor((today.getTime() - inv.dueAt.getTime()) / DAY))
    const ageDays = Math.max(0, Math.floor((today.getTime() - inv.issuedAt.getTime()) / DAY))
    const overdue = !isPaid && daysPastDue > 0

    return {
      id: inv.id,
      number: inv.number,
      customerId: inv.customer.id,
      customer: inv.customer.name,
      jobType: inv.jobType,
      jobNumber: inv.job?.number ?? null,
      tech: inv.technician?.name ?? null,
      amount: num(inv.amount),
      issuedAt: inv.issuedAt.toISOString(),
      dueAt: inv.dueAt.toISOString(),
      paidAt: inv.paidAt?.toISOString() ?? null,
      status: invoiceStatusLabel(inv.status),
      qbStatus: qbStatusLabel(inv.qbStatus),
      overdue,
      daysPastDue,
      ageDays,
      bucket: isPaid ? null : bucketFor(ageDays),
    }
  })
})

export interface InvoiceSummary {
  totalOutstanding: number
  outstandingCount: number
  totalCollected: number
  collectedCount: number
  totalOverdue: number
  overdueCount: number
  draftCount: number
  qbPendingCount: number
  /** Weighted average age of open receivables, in days. */
  avgDaysOutstanding: number
  buckets: {
    key: AgingBucket
    label: string
    amount: number
    count: number
    /** Share of total outstanding, 0–100. */
    percent: number
  }[]
}

export const getInvoiceSummary = cache(async (): Promise<InvoiceSummary> => {
  const invoices = await getInvoices()

  const open = invoices.filter(i => i.status !== 'paid')
  const paid = invoices.filter(i => i.status === 'paid')
  const overdue = invoices.filter(i => i.overdue)

  const totalOutstanding = open.reduce((a, i) => a + i.amount, 0)

  const bucketDefs: { key: AgingBucket; label: string }[] = [
    { key: '0-30', label: '0–30 days' },
    { key: '31-60', label: '31–60 days' },
    { key: '60+', label: '60+ days' },
  ]

  const buckets = bucketDefs.map(def => {
    const rows = open.filter(i => i.bucket === def.key)
    const amount = rows.reduce((a, i) => a + i.amount, 0)
    return {
      ...def,
      amount,
      count: rows.length,
      percent: totalOutstanding > 0 ? (amount / totalOutstanding) * 100 : 0,
    }
  })

  const weightedAge = open.reduce((a, i) => a + i.ageDays * i.amount, 0)

  return {
    totalOutstanding,
    outstandingCount: open.length,
    totalCollected: paid.reduce((a, i) => a + i.amount, 0),
    collectedCount: paid.length,
    totalOverdue: overdue.reduce((a, i) => a + i.amount, 0),
    overdueCount: overdue.length,
    draftCount: invoices.filter(i => i.status === 'draft').length,
    qbPendingCount: invoices.filter(i => i.qbStatus === 'pending').length,
    avgDaysOutstanding: totalOutstanding > 0 ? Math.round(weightedAge / totalOutstanding) : 0,
    buckets,
  }
})

/**
 * Jobs that don't have an invoice yet — what the "New Invoice" form offers to
 * bill against. Newest first, so the work just finished is at the top.
 */
export const getInvoiceableJobs = cache(async () => {
  const companyId = await getCompanyId()
  const rows = await prisma.job.findMany({
    where: { companyId, invoice: null, status: { not: 'CANCELLED' } },
    orderBy: { scheduledAt: 'desc' },
    take: 200,
    select: { id: true, customerId: true, number: true, serviceType: true, amount: true },
  })
  return rows.map(j => ({
    id: j.id,
    customerId: j.customerId,
    number: j.number,
    serviceType: j.serviceType,
    amount: num(j.amount),
  }))
})
