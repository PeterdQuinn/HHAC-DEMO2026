import { cache } from 'react'
import { prisma } from '@/lib/prisma'
import { getCompanyId } from '@/lib/tenant'
import { getOperatingDay, utcDayStart } from '@/lib/operating-day'
import { getTechnicians } from '@/lib/queries/people'
import { num, categoryLabel, CATEGORY_COLORS, CATEGORY_ORDER } from '@/lib/format'

const DAY = 86400000

function startOfToday(): Date {
  return utcDayStart(new Date())
}

export interface OverviewStats {
  todayRevenue: number
  yesterdayRevenue: number
  revenueChangePercent: number
  jobsToday: number
  jobsYesterday: number
  activeTechs: number
  totalTechs: number
  openInvoiceCount: number
  outstandingAmount: number
  emergencyJobsQueued: number
}

export const getOverviewStats = cache(async (): Promise<OverviewStats> => {
  const companyId = await getCompanyId()
  const { start: today, end: tomorrow, previousStart: yesterday } = await getOperatingDay(companyId)

  const [
    todayJobs,
    yesterdayJobs,
    technicians,
    totalTechs,
    openInvoices,
    emergencyQueued,
  ] = await Promise.all([
    prisma.job.findMany({
      where: { companyId, scheduledAt: { gte: today, lt: tomorrow } },
      select: { amount: true, status: true },
    }),
    prisma.job.findMany({
      where: { companyId, scheduledAt: { gte: yesterday, lt: today } },
      select: { amount: true, status: true },
    }),
    // Derived from the board, not the stored status column, so the Overview
    // count agrees with the technicians page and the dispatch lanes.
    getTechnicians(),
    prisma.technician.count({ where: { companyId } }),
    prisma.invoice.findMany({
      where: { companyId, status: { not: 'PAID' } },
      select: { amount: true },
    }),
    prisma.job.count({
      where: {
        companyId,
        category: 'EMERGENCY',
        status: { in: ['PENDING', 'DISPATCHED'] },
        scheduledAt: { gte: today, lt: tomorrow },
      },
    }),
  ])

  const todayRevenue = todayJobs
    .filter(j => j.status === 'COMPLETED')
    .reduce((a, j) => a + num(j.amount), 0)
  const yesterdayRevenue = yesterdayJobs
    .filter(j => j.status === 'COMPLETED')
    .reduce((a, j) => a + num(j.amount), 0)

  return {
    todayRevenue,
    yesterdayRevenue,
    revenueChangePercent:
      yesterdayRevenue > 0 ? ((todayRevenue - yesterdayRevenue) / yesterdayRevenue) * 100 : 0,
    jobsToday: todayJobs.filter(j => j.status !== 'CANCELLED').length,
    jobsYesterday: yesterdayJobs.filter(j => j.status !== 'CANCELLED').length,
    activeTechs: technicians.filter(t => t.status === 'on-job' || t.status === 'en-route').length,
    totalTechs,
    openInvoiceCount: openInvoices.length,
    outstandingAmount: openInvoices.reduce((a, i) => a + num(i.amount), 0),
    emergencyJobsQueued: emergencyQueued,
  }
})

/** Last seven days of billing, oldest first — the Overview area chart. */
export const getWeeklyRevenue = cache(async () => {
  const companyId = await getCompanyId()
  const today = startOfToday()
  const start = new Date(today.getTime() - 6 * DAY)
  const end = new Date(today.getTime() + DAY)

  const jobs = await prisma.job.findMany({
    where: { companyId, status: 'COMPLETED', completedAt: { gte: start, lt: end } },
    select: { amount: true, completedAt: true },
  })

  const days: { day: string; date: string; revenue: number; jobs: number }[] = []
  for (let i = 0; i < 7; i++) {
    const d = new Date(start.getTime() + i * DAY)
    days.push({
      day: d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
      date: d.toISOString(),
      revenue: 0,
      jobs: 0,
    })
  }

  for (const j of jobs) {
    if (!j.completedAt) continue
    const idx = Math.floor(
      (Date.UTC(
        j.completedAt.getUTCFullYear(),
        j.completedAt.getUTCMonth(),
        j.completedAt.getUTCDate(),
      ) -
        start.getTime()) /
        DAY,
    )
    if (idx >= 0 && idx < 7) {
      days[idx].revenue += num(j.amount)
      days[idx].jobs += 1
    }
  }

  const total = days.reduce((a, d) => a + d.revenue, 0)
  return { days, total }
})

/** Job mix by service category over the last 90 days — the Overview donut. */
export const getJobTypeMix = cache(async () => {
  const companyId = await getCompanyId()
  const since = new Date(startOfToday().getTime() - 90 * DAY)

  const grouped = await prisma.job.groupBy({
    by: ['category'],
    where: { companyId, status: 'COMPLETED', completedAt: { gte: since } },
    _count: { _all: true },
  })

  const total = grouped.reduce((a, g) => a + g._count._all, 0)

  return CATEGORY_ORDER.map(category => {
    const row = grouped.find(g => g.category === category)
    const count = row?._count._all ?? 0
    return {
      name: categoryLabel(category),
      color: CATEGORY_COLORS[category],
      count,
      value: total > 0 ? Math.round((count / total) * 100) : 0,
    }
  }).filter(c => c.count > 0)
})
