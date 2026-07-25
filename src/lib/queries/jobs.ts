import { cache } from 'react'
import { prisma } from '@/lib/prisma'
import { getCompanyId } from '@/lib/tenant'
import { num, jobStatusLabel, categoryLabel, type JobStatusLabel } from '@/lib/format'

export type JobScope = 'today' | 'month' | 'all'

export interface JobRow {
  id: string
  number: string
  customerId: string
  customer: string
  phone: string | null
  address: string | null
  technicianId: string | null
  tech: string | null
  techColor: string | null
  serviceType: string
  category: string
  status: JobStatusLabel
  timeLabel: string | null
  scheduledAt: string
  amount: number
}

const jobInclude = {
  customer: { select: { id: true, name: true, phone: true } },
  technician: { select: { id: true, name: true, color: true } },
} as const

type JobWithRelations = Awaited<
  ReturnType<typeof prisma.job.findMany<{ include: typeof jobInclude }>>
>[number]

function toRow(j: JobWithRelations): JobRow {
  return {
    id: j.id,
    number: j.number,
    customerId: j.customer.id,
    customer: j.customer.name,
    phone: j.customer.phone,
    address: j.address,
    technicianId: j.technician?.id ?? null,
    tech: j.technician?.name ?? null,
    techColor: j.technician?.color ?? null,
    serviceType: j.serviceType,
    category: categoryLabel(j.category),
    status: jobStatusLabel(j.status),
    timeLabel: j.timeLabel,
    scheduledAt: j.scheduledAt.toISOString(),
    amount: num(j.amount),
  }
}

/** UTC day boundaries for "today" — matches how the seed stores dates. */
function todayRange() {
  const now = new Date()
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  return { start, end: new Date(start.getTime() + 86400000) }
}

export const getJobs = cache(async (scope: JobScope = 'today'): Promise<JobRow[]> => {
  const companyId = await getCompanyId()

  let where: { companyId: string; scheduledAt?: { gte: Date; lt?: Date } } = { companyId }
  if (scope === 'today') {
    const { start, end } = todayRange()
    where = { companyId, scheduledAt: { gte: start, lt: end } }
  } else if (scope === 'month') {
    const { end } = todayRange()
    where = { companyId, scheduledAt: { gte: new Date(end.getTime() - 30 * 86400000), lt: end } }
  }

  const rows = await prisma.job.findMany({
    where,
    include: jobInclude,
    orderBy: { scheduledAt: scope === 'today' ? 'asc' : 'desc' },
    take: scope === 'all' ? 400 : undefined,
  })

  return rows.map(toRow)
})

export const getJobCountsByScope = cache(async () => {
  const companyId = await getCompanyId()
  const { start, end } = todayRange()
  const [today, month, all] = await Promise.all([
    prisma.job.count({ where: { companyId, scheduledAt: { gte: start, lt: end } } }),
    prisma.job.count({
      where: { companyId, scheduledAt: { gte: new Date(end.getTime() - 30 * 86400000), lt: end } },
    }),
    prisma.job.count({ where: { companyId } }),
  ])
  return { today, month, all: Math.min(all, 400), allTotal: all }
})

/** Single job with everything the quote presenter needs. */
export const getJobForQuote = cache(async (jobId: string) => {
  const companyId = await getCompanyId()
  const job = await prisma.job.findFirst({
    where: { id: jobId, companyId },
    include: {
      customer: true,
      technician: { select: { id: true, name: true, initials: true, color: true, phone: true } },
    },
  })
  if (!job) return null

  return {
    id: job.id,
    number: job.number,
    serviceType: job.serviceType,
    category: job.category,
    categoryName: categoryLabel(job.category),
    status: jobStatusLabel(job.status),
    scheduledAt: job.scheduledAt.toISOString(),
    timeLabel: job.timeLabel,
    address: job.address,
    notes: job.notes,
    amount: num(job.amount),
    customer: {
      id: job.customer.id,
      name: job.customer.name,
      phone: job.customer.phone,
      email: job.customer.email,
      address: job.customer.address,
      membership: job.customer.membership,
    },
    technician: job.technician,
  }
})

/** Jobs offered in the "Build Quote" picker — open work, newest first. */
export const getQuotableJobs = cache(async (): Promise<JobRow[]> => {
  const companyId = await getCompanyId()
  const rows = await prisma.job.findMany({
    where: { companyId, status: { in: ['PENDING', 'DISPATCHED', 'IN_PROGRESS'] } },
    include: jobInclude,
    orderBy: { scheduledAt: 'desc' },
    take: 40,
  })
  return rows.map(toRow)
})
