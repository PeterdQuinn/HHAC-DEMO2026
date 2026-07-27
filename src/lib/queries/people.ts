import { cache } from 'react'
import { prisma } from '@/lib/prisma'
import { getCompanyId } from '@/lib/tenant'
import { getDispatchBoard, snapshotsFor } from '@/lib/queries/dispatch'
import { deriveTechState } from '@/lib/tech-status'
import { num, jobStatusLabel, categoryLabel, type JobStatusLabel, type TechStatusLabel } from '@/lib/format'

// ---------------------------------------------------------------------------
// Technicians
// ---------------------------------------------------------------------------

export interface TechnicianRow {
  id: string
  name: string
  initials: string
  phone: string | null
  email: string | null
  /** Derived from this tech's jobs on the board — see lib/tech-status.ts. */
  status: TechStatusLabel
  offDuty: boolean
  currentJob: string | null
  currentJobId: string | null
  /** Jobs on the board that still need finishing. */
  activeJobs: number
  todayJobs: number
  todayRevenue: number
  lifetimeJobs: number
  rating: number
  specialties: string[]
  color: string
}

/**
 * The roster, with live state read off the dispatch board rather than the
 * stored status column — the technicians page and the dispatch board are
 * looking at literally the same job rows.
 */
export const getTechnicians = cache(async (): Promise<TechnicianRow[]> => {
  const companyId = await getCompanyId()

  const [board, techs] = await Promise.all([
    getDispatchBoard(),
    prisma.technician.findMany({ where: { companyId }, orderBy: { createdAt: 'asc' } }),
  ])

  return techs.map(t => {
    const mine = board.jobs.filter(j => j.technicianId === t.id)
    const live = deriveTechState(snapshotsFor(board.jobs, t.id), t.status === 'OFF_DUTY')

    return {
      id: t.id,
      name: t.name,
      initials: t.initials,
      phone: t.phone,
      email: t.email,
      status: live.status,
      offDuty: t.status === 'OFF_DUTY',
      currentJob: live.currentJob,
      currentJobId: live.activeJob?.id ?? null,
      activeJobs: live.activeCount,
      todayJobs: mine.length,
      todayRevenue: mine.filter(j => j.status === 'COMPLETED').reduce((a, j) => a + j.amount, 0),
      lifetimeJobs: t.lifetimeJobs,
      rating: t.rating,
      specialties: t.specialties,
      color: t.color,
    }
  })
})

// ---------------------------------------------------------------------------
// Recent work per tech — the history half of a technician's profile
// ---------------------------------------------------------------------------

export interface TechJobHistoryRow {
  id: string
  number: string
  scheduledAt: string
  completedAt: string | null
  customer: string
  serviceType: string
  category: string
  status: JobStatusLabel
  amount: number
  isCallback: boolean
}

/** Recent jobs keyed by technician id, newest first. */
export const getTechnicianJobHistory = cache(
  async (perTech = 10): Promise<Record<string, TechJobHistoryRow[]>> => {
    const companyId = await getCompanyId()
    const techs = await prisma.technician.findMany({ where: { companyId }, select: { id: true } })

    const lists = await Promise.all(
      techs.map(t =>
        prisma.job.findMany({
          where: { companyId, technicianId: t.id, status: { not: 'CANCELLED' } },
          orderBy: { scheduledAt: 'desc' },
          take: perTech,
          include: { customer: { select: { name: true } } },
        }),
      ),
    )

    const out: Record<string, TechJobHistoryRow[]> = {}
    techs.forEach((t, i) => {
      out[t.id] = lists[i].map(j => ({
        id: j.id,
        number: j.number,
        scheduledAt: j.scheduledAt.toISOString(),
        completedAt: j.completedAt?.toISOString() ?? null,
        customer: j.customer.name,
        serviceType: j.serviceType,
        category: categoryLabel(j.category),
        status: jobStatusLabel(j.status),
        amount: num(j.amount),
        isCallback: j.isCallback,
      }))
    })
    return out
  },
)

// ---------------------------------------------------------------------------
// Technician performance — what an owner actually judges a tech on
// ---------------------------------------------------------------------------

export type PerfRange = 'month' | '90d' | 'lifetime'

export interface TechPerformanceRow {
  id: string
  name: string
  initials: string
  color: string
  specialty: string
  /** Billed revenue from this tech's completed, non-warranty jobs. */
  revenue: number
  avgTicket: number
  jobsCompleted: number
  /** Warranty jobs raised against work this tech originally performed. */
  callbacks: number
  callbackRate: number
  quotesSent: number
  quotesWon: number
  closeRate: number
  rating: number
}

function rangeStart(range: PerfRange): Date | null {
  const now = new Date()
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  if (range === 'month') return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
  if (range === '90d') return new Date(today.getTime() - 90 * 86400000)
  return null
}

/**
 * Callback rate is attributed to the tech who did the ORIGINAL job, not whoever
 * went back to fix it — the point is whose work failed. Warranty jobs are
 * excluded from revenue and job counts so they can't flatter an average ticket.
 */
export const getTechnicianPerformance = cache(
  async (range: PerfRange): Promise<TechPerformanceRow[]> => {
    const companyId = await getCompanyId()
    const start = rangeStart(range)
    const withinRange = start ? { gte: start } : undefined

    const [techs, jobs, quotes] = await Promise.all([
      prisma.technician.findMany({ where: { companyId }, orderBy: { createdAt: 'asc' } }),
      prisma.job.findMany({
        where: {
          companyId,
          status: 'COMPLETED',
          isCallback: false,
          ...(withinRange ? { completedAt: withinRange } : {}),
        },
        select: {
          technicianId: true,
          amount: true,
          _count: { select: { callbacks: true } },
        },
      }),
      prisma.quote.findMany({
        where: { companyId, sentAt: withinRange ?? { not: null } },
        select: {
          technicianId: true,
          status: true,
          // Fall back to the job's tech when a quote isn't directly attributed.
          job: { select: { technicianId: true } },
        },
      }),
    ])

    const stats = new Map<string, { revenue: number; jobs: number; callbacks: number }>()
    for (const t of techs) stats.set(t.id, { revenue: 0, jobs: 0, callbacks: 0 })

    for (const j of jobs) {
      if (!j.technicianId) continue
      const s = stats.get(j.technicianId)
      if (!s) continue
      s.revenue += num(j.amount)
      s.jobs += 1
      s.callbacks += j._count.callbacks
    }

    const quoteStats = new Map<string, { sent: number; won: number }>()
    for (const t of techs) quoteStats.set(t.id, { sent: 0, won: 0 })

    for (const q of quotes) {
      const techId = q.technicianId ?? q.job?.technicianId
      if (!techId) continue
      const s = quoteStats.get(techId)
      if (!s) continue
      s.sent += 1
      if (q.status === 'ACCEPTED') s.won += 1
    }

    return techs.map(t => {
      const s = stats.get(t.id)!
      const q = quoteStats.get(t.id)!
      return {
        id: t.id,
        name: t.name,
        initials: t.initials,
        color: t.color,
        specialty: t.specialties[0] ?? 'General',
        revenue: s.revenue,
        avgTicket: s.jobs > 0 ? s.revenue / s.jobs : 0,
        jobsCompleted: s.jobs,
        callbacks: s.callbacks,
        callbackRate: s.jobs > 0 ? (s.callbacks / s.jobs) * 100 : 0,
        quotesSent: q.sent,
        quotesWon: q.won,
        closeRate: q.sent > 0 ? (q.won / q.sent) * 100 : 0,
        rating: t.rating,
      }
    })
  },
)

/** All three ranges at once, so the toggle switches without a round trip. */
export async function getTechnicianPerformanceAllRanges(): Promise<
  Record<PerfRange, TechPerformanceRow[]>
> {
  const [month, ninety, lifetime] = await Promise.all([
    getTechnicianPerformance('month'),
    getTechnicianPerformance('90d'),
    getTechnicianPerformance('lifetime'),
  ])
  return { month, '90d': ninety, lifetime }
}

// ---------------------------------------------------------------------------
// Customers
// ---------------------------------------------------------------------------

export interface CustomerRow {
  id: string
  name: string
  phone: string | null
  email: string | null
  address: string | null
  membership: boolean
  source: string
  totalJobs: number
  totalSpent: number
  lastService: string | null
  createdAt: string
}

export const getCustomers = cache(async (): Promise<CustomerRow[]> => {
  const companyId = await getCompanyId()

  const rows = await prisma.customer.findMany({
    where: { companyId },
    orderBy: [{ createdAt: 'desc' }],
    include: {
      jobs: {
        where: { status: 'COMPLETED' },
        select: { amount: true, completedAt: true },
        orderBy: { completedAt: 'desc' },
      },
    },
  })

  return rows.map(c => ({
    id: c.id,
    name: c.name,
    phone: c.phone,
    email: c.email,
    address: c.address,
    membership: c.membership,
    source: c.source,
    totalJobs: c.jobs.length,
    totalSpent: c.jobs.reduce((a, j) => a + num(j.amount), 0),
    lastService: c.jobs[0]?.completedAt?.toISOString() ?? null,
    createdAt: c.createdAt.toISOString(),
  }))
})

export const getCustomerStats = cache(async () => {
  const customers = await getCustomers()
  const totalSpent = customers.reduce((a, c) => a + c.totalSpent, 0)
  const totalJobs = customers.reduce((a, c) => a + c.totalJobs, 0)
  return {
    count: customers.length,
    members: customers.filter(c => c.membership).length,
    leads: customers.filter(c => c.source === 'missed-call').length,
    avgJobs: customers.length ? totalJobs / customers.length : 0,
    totalRevenue: totalSpent,
  }
})
