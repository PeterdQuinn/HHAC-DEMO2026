import { cache } from 'react'
import type { ServiceCategory } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getCompanyId } from '@/lib/tenant'
import {
  num,
  categoryLabel,
  jobStatusLabel,
  invoiceStatusLabel,
  qbStatusLabel,
  quoteStatusLabel,
  paymentMethodLabel,
  monthKeyToLabel,
  monthKeyToShortLabel,
  monthRange,
  toMonthKey,
  CATEGORY_COLORS,
  CATEGORY_ORDER,
  type JobStatusLabel,
  type InvoiceStatusLabel,
  type QBStatusLabel,
  type QuoteStatusLabel,
} from '@/lib/format'

// ---------------------------------------------------------------------------
// Trailing-12-month revenue (drives the clickable Reports chart)
// ---------------------------------------------------------------------------

export interface MonthlyPoint {
  /** "2025-10" — the drill-down route segment. */
  key: string
  /** "Oct" */
  month: string
  /** "October 2025" */
  label: string
  revenue: number
  jobs: number
}

/** Trailing 12 months, oldest first, ending with the current month. */
export function trailingMonthKeys(count = 12): string[] {
  const now = new Date()
  const keys: string[] = []
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1))
    keys.push(toMonthKey(d))
  }
  return keys
}

export const getMonthlyRevenue = cache(async (): Promise<MonthlyPoint[]> => {
  const companyId = await getCompanyId()
  const keys = trailingMonthKeys(12)
  const windowStart = monthRange(keys[0]).start
  const windowEnd = monthRange(keys[keys.length - 1]).end

  const jobs = await prisma.job.findMany({
    where: {
      companyId,
      status: 'COMPLETED',
      completedAt: { gte: windowStart, lt: windowEnd },
    },
    select: { amount: true, completedAt: true },
  })

  const totals = new Map<string, { revenue: number; jobs: number }>()
  for (const key of keys) totals.set(key, { revenue: 0, jobs: 0 })

  for (const j of jobs) {
    if (!j.completedAt) continue
    const bucket = totals.get(toMonthKey(j.completedAt))
    if (!bucket) continue
    bucket.revenue += num(j.amount)
    bucket.jobs += 1
  }

  return keys.map(key => ({
    key,
    month: monthKeyToShortLabel(key),
    label: monthKeyToLabel(key),
    revenue: totals.get(key)!.revenue,
    jobs: totals.get(key)!.jobs,
  }))
})

// ---------------------------------------------------------------------------
// Headline KPIs for the Reports page
// ---------------------------------------------------------------------------

export const getReportKpis = cache(async () => {
  const companyId = await getCompanyId()
  const monthly = await getMonthlyRevenue()

  const totalRevenue = monthly.reduce((a, m) => a + m.revenue, 0)
  const completedJobs = monthly.reduce((a, m) => a + m.jobs, 0)
  const best = monthly.reduce((a, m) => (m.revenue > a.revenue ? m : a), monthly[0])

  const [allJobs, cancelled] = await Promise.all([
    prisma.job.count({ where: { companyId } }),
    prisma.job.count({ where: { companyId, status: 'CANCELLED' } }),
  ])

  return {
    totalRevenue,
    avgMonthly: monthly.length ? Math.round(totalRevenue / monthly.length) : 0,
    bestMonth: best,
    completedJobs,
    completionRate: allJobs > 0 ? ((allJobs - cancelled) / allJobs) * 100 : 0,
    avgJobValue: completedJobs > 0 ? Math.round(totalRevenue / completedJobs) : 0,
  }
})

/** Revenue split by service category across the trailing window. */
export const getCategoryBreakdown = cache(async () => {
  const companyId = await getCompanyId()
  const keys = trailingMonthKeys(12)
  const start = monthRange(keys[0]).start
  const end = monthRange(keys[keys.length - 1]).end

  const grouped = await prisma.job.groupBy({
    by: ['category'],
    where: { companyId, status: 'COMPLETED', completedAt: { gte: start, lt: end } },
    _sum: { amount: true },
    _count: { _all: true },
  })

  const total = grouped.reduce((a, g) => a + num(g._sum.amount), 0)

  return CATEGORY_ORDER.map(category => {
    const row = grouped.find(g => g.category === category)
    const amount = num(row?._sum.amount)
    return {
      category,
      name: categoryLabel(category),
      color: CATEGORY_COLORS[category],
      value: amount,
      jobs: row?._count._all ?? 0,
      percent: total > 0 ? (amount / total) * 100 : 0,
    }
  })
})

// ---------------------------------------------------------------------------
// Month drill-down
// ---------------------------------------------------------------------------

export interface MonthReport {
  key: string
  label: string
  totalRevenue: number
  stats: {
    jobsCompleted: number
    invoicesIssued: number
    amountInvoiced: number
    amountCollected: number
    amountOutstanding: number
    newCustomers: number
  }
  byCategory: {
    category: ServiceCategory
    name: string
    color: string
    amount: number
    jobs: number
    percent: number
  }[]
  byTechnician: {
    id: string
    name: string
    initials: string
    color: string
    amount: number
    jobs: number
    percent: number
  }[]
  jobs: {
    id: string
    number: string
    date: string
    customer: string
    tech: string | null
    serviceType: string
    category: string
    status: JobStatusLabel
    amount: number
  }[]
  invoices: {
    id: string
    number: string
    customer: string
    amount: number
    issuedAt: string
    dueAt: string
    status: InvoiceStatusLabel
    overdue: boolean
    qbStatus: QBStatusLabel
  }[]
  invoiceTotals: {
    invoiced: number
    paid: number
    outstanding: number
    overdue: number
  }
  payments: {
    id: string
    date: string
    customer: string
    invoiceNumber: string
    amount: number
    method: string
  }[]
  paymentsTotal: number
  purchases: {
    id: string
    date: string
    item: string
    vendor: string | null
    jobNumber: string | null
    category: string
    cost: number
  }[]
  purchasesTotal: number
  quotes: {
    id: string
    number: string
    customer: string
    title: string | null
    sentAt: string | null
    status: QuoteStatusLabel
    selectedTier: string | null
    amount: number
  }[]
  quoteSummary: {
    sent: number
    closed: number
    closedValue: number
    open: number
    openValue: number
    declined: number
    declinedValue: number
    closeRate: number
  }
}

export const getMonthReport = cache(async (key: string): Promise<MonthReport | null> => {
  const companyId = await getCompanyId()
  const { start, end } = monthRange(key)
  const today = new Date()
  const range = { gte: start, lt: end }

  const [completedJobs, allJobs, invoices, payments, purchases, quotes, newCustomers] =
    await Promise.all([
      prisma.job.findMany({
        where: { companyId, status: 'COMPLETED', completedAt: range },
        include: {
          customer: { select: { name: true } },
          technician: { select: { id: true, name: true, initials: true, color: true } },
        },
        orderBy: { completedAt: 'asc' },
      }),
      prisma.job.findMany({
        where: { companyId, scheduledAt: range },
        include: {
          customer: { select: { name: true } },
          technician: { select: { name: true } },
        },
        orderBy: { scheduledAt: 'asc' },
      }),
      prisma.invoice.findMany({
        where: { companyId, issuedAt: range },
        include: { customer: { select: { name: true } } },
        orderBy: { issuedAt: 'asc' },
      }),
      prisma.payment.findMany({
        where: { companyId, receivedAt: range },
        include: {
          customer: { select: { name: true } },
          invoice: { select: { number: true } },
        },
        orderBy: { receivedAt: 'asc' },
      }),
      prisma.purchase.findMany({
        where: { companyId, purchasedAt: range },
        include: { job: { select: { number: true } } },
        orderBy: { purchasedAt: 'asc' },
      }),
      prisma.quote.findMany({
        where: { companyId, sentAt: range },
        include: { customer: { select: { name: true } } },
        orderBy: { sentAt: 'asc' },
      }),
      prisma.customer.count({ where: { companyId, createdAt: range } }),
    ])

  // A month with nothing in it isn't a report — let the page 404.
  if (completedJobs.length === 0 && invoices.length === 0 && allJobs.length === 0) return null

  const totalRevenue = completedJobs.reduce((a, j) => a + num(j.amount), 0)

  // --- revenue by category ---
  const byCategory = CATEGORY_ORDER.map(category => {
    const rows = completedJobs.filter(j => j.category === category)
    const amount = rows.reduce((a, j) => a + num(j.amount), 0)
    return {
      category,
      name: categoryLabel(category),
      color: CATEGORY_COLORS[category],
      amount,
      jobs: rows.length,
      percent: totalRevenue > 0 ? (amount / totalRevenue) * 100 : 0,
    }
  }).filter(c => c.jobs > 0)

  // --- revenue by technician ---
  const techMap = new Map<
    string,
    { id: string; name: string; initials: string; color: string; amount: number; jobs: number }
  >()
  for (const j of completedJobs) {
    if (!j.technician) continue
    const existing = techMap.get(j.technician.id) ?? {
      id: j.technician.id,
      name: j.technician.name,
      initials: j.technician.initials,
      color: j.technician.color,
      amount: 0,
      jobs: 0,
    }
    existing.amount += num(j.amount)
    existing.jobs += 1
    techMap.set(j.technician.id, existing)
  }
  const byTechnician = [...techMap.values()]
    .map(t => ({ ...t, percent: totalRevenue > 0 ? (t.amount / totalRevenue) * 100 : 0 }))
    .sort((a, b) => b.amount - a.amount)

  // --- invoices ---
  const invoiceRows = invoices.map(inv => {
    const overdue = inv.status !== 'PAID' && inv.dueAt.getTime() < today.getTime()
    return {
      id: inv.id,
      number: inv.number,
      customer: inv.customer.name,
      amount: num(inv.amount),
      issuedAt: inv.issuedAt.toISOString(),
      dueAt: inv.dueAt.toISOString(),
      status: invoiceStatusLabel(inv.status),
      overdue,
      qbStatus: qbStatusLabel(inv.qbStatus),
    }
  })

  const invoiceTotals = {
    invoiced: invoiceRows.reduce((a, i) => a + i.amount, 0),
    paid: invoiceRows.filter(i => i.status === 'paid').reduce((a, i) => a + i.amount, 0),
    outstanding: invoiceRows.filter(i => i.status !== 'paid').reduce((a, i) => a + i.amount, 0),
    overdue: invoiceRows.filter(i => i.overdue).reduce((a, i) => a + i.amount, 0),
  }

  // --- quotes ---
  const quoteRows = quotes.map(q => ({
    id: q.id,
    number: q.number,
    customer: q.customer.name,
    title: q.title,
    sentAt: q.sentAt?.toISOString() ?? null,
    status: quoteStatusLabel(q.status),
    selectedTier: q.selectedTier,
    amount: num(q.amount),
  }))

  const closedQuotes = quoteRows.filter(q => q.status === 'accepted')
  const openQuotes = quoteRows.filter(q => q.status === 'sent' || q.status === 'draft')
  const declinedQuotes = quoteRows.filter(q => q.status === 'declined' || q.status === 'expired')

  return {
    key,
    label: monthKeyToLabel(key),
    totalRevenue,
    stats: {
      jobsCompleted: completedJobs.length,
      invoicesIssued: invoiceRows.length,
      amountInvoiced: invoiceTotals.invoiced,
      amountCollected: payments.reduce((a, p) => a + num(p.amount), 0),
      amountOutstanding: invoiceTotals.outstanding,
      newCustomers,
    },
    byCategory,
    byTechnician,
    jobs: allJobs.map(j => ({
      id: j.id,
      number: j.number,
      date: (j.completedAt ?? j.scheduledAt).toISOString(),
      customer: j.customer.name,
      tech: j.technician?.name ?? null,
      serviceType: j.serviceType,
      category: categoryLabel(j.category),
      status: jobStatusLabel(j.status),
      amount: num(j.amount),
    })),
    invoices: invoiceRows,
    invoiceTotals,
    payments: payments.map(p => ({
      id: p.id,
      date: p.receivedAt.toISOString(),
      customer: p.customer.name,
      invoiceNumber: p.invoice.number,
      amount: num(p.amount),
      method: paymentMethodLabel(p.method),
    })),
    paymentsTotal: payments.reduce((a, p) => a + num(p.amount), 0),
    purchases: purchases.map(p => ({
      id: p.id,
      date: p.purchasedAt.toISOString(),
      item: p.item,
      vendor: p.vendor,
      jobNumber: p.job?.number ?? null,
      category: p.category,
      cost: num(p.cost) * p.quantity,
    })),
    purchasesTotal: purchases.reduce((a, p) => a + num(p.cost) * p.quantity, 0),
    quotes: quoteRows,
    quoteSummary: {
      sent: quoteRows.length,
      closed: closedQuotes.length,
      closedValue: closedQuotes.reduce((a, q) => a + q.amount, 0),
      open: openQuotes.length,
      openValue: openQuotes.reduce((a, q) => a + q.amount, 0),
      declined: declinedQuotes.length,
      declinedValue: declinedQuotes.reduce((a, q) => a + q.amount, 0),
      closeRate: quoteRows.length > 0 ? (closedQuotes.length / quoteRows.length) * 100 : 0,
    },
  }
})
