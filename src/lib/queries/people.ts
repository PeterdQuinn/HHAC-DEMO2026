import { cache } from 'react'
import { prisma } from '@/lib/prisma'
import { getCompanyId } from '@/lib/tenant'
import { num, techStatusLabel, type TechStatusLabel } from '@/lib/format'

// ---------------------------------------------------------------------------
// Technicians
// ---------------------------------------------------------------------------

export interface TechnicianRow {
  id: string
  name: string
  initials: string
  phone: string | null
  status: TechStatusLabel
  currentJob: string | null
  todayJobs: number
  todayRevenue: number
  lifetimeJobs: number
  rating: number
  specialties: string[]
  color: string
}

function todayRange() {
  const now = new Date()
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  return { start, end: new Date(start.getTime() + 86400000) }
}

export const getTechnicians = cache(async (): Promise<TechnicianRow[]> => {
  const companyId = await getCompanyId()
  const { start, end } = todayRange()

  const techs = await prisma.technician.findMany({
    where: { companyId },
    orderBy: { createdAt: 'asc' },
    include: {
      // Today's assignments, so the per-tech counters are computed, not stored.
      jobs: {
        where: { scheduledAt: { gte: start, lt: end }, status: { not: 'CANCELLED' } },
        select: { amount: true, status: true, number: true, serviceType: true, address: true },
      },
    },
  })

  return techs.map(t => ({
    id: t.id,
    name: t.name,
    initials: t.initials,
    phone: t.phone,
    status: techStatusLabel(t.status),
    currentJob: t.currentJobRef,
    todayJobs: t.jobs.length,
    todayRevenue: t.jobs
      .filter(j => j.status === 'COMPLETED')
      .reduce((a, j) => a + num(j.amount), 0),
    lifetimeJobs: t.lifetimeJobs,
    rating: t.rating,
    specialties: t.specialties,
    color: t.color,
  }))
})

/** Ranked by lifetime completed jobs — the Reports leaderboard. */
export const getTechnicianLeaderboard = cache(async () => {
  const techs = await getTechnicians()
  return [...techs].sort((a, b) => b.lifetimeJobs - a.lifetimeJobs)
})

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
