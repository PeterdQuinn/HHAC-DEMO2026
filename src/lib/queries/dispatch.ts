import { cache } from 'react'
import type { JobStatus, ServiceCategory } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getCompanyId } from '@/lib/tenant'
import { getOperatingDay, type OperatingDay } from '@/lib/operating-day'
import { deriveTechState, type TechJobSnapshot } from '@/lib/tech-status'
import { num, categoryLabel, type TechStatusLabel } from '@/lib/format'

/**
 * Estimated on-site duration by service type. Jobs don't carry a duration, so
 * conflict detection uses these — an install blocks most of a day, a tune-up
 * an hour. Dispatchers can still double-book on purpose; we only warn.
 */
const DURATION_MINUTES: Record<ServiceCategory, number> = {
  MAINTENANCE: 60,
  REPAIR: 120,
  EMERGENCY: 120,
  // On-site block for an install, not the whole job. At a full day this
  // overlapped the same tech's later calls and the board opened showing
  // conflicts nobody had caused — which trains the dispatcher to ignore them.
  INSTALL: 180,
}

export type DispatchState = 'unassigned' | 'assigned' | 'en-route' | 'on-site' | 'completed'

export interface DispatchJob {
  id: string
  number: string
  customer: string
  address: string | null
  serviceType: string
  category: string
  rawCategory: ServiceCategory
  isEmergency: boolean
  timeLabel: string | null
  scheduledAt: string
  endsAt: string
  durationMinutes: number
  amount: number
  technicianId: string | null
  state: DispatchState
  status: JobStatus
  notes: string | null
  lastAssignedFrom: string | null
  lastAssignedAt: string | null
  reassignCount: number
  /** Job numbers this job overlaps with on the same tech's schedule. */
  conflictsWith: string[]
}

export interface DispatchTech {
  id: string
  name: string
  initials: string
  color: string
  phone: string | null
  /** Derived from this tech's jobs on the board, never from a stored guess. */
  status: TechStatusLabel
  offDuty: boolean
  specialties: string[]
}

export function dispatchState(status: JobStatus, technicianId: string | null): DispatchState {
  if (status === 'COMPLETED') return 'completed'
  if (status === 'IN_PROGRESS') return 'on-site'
  if (status === 'EN_ROUTE') return 'en-route'
  if (!technicianId) return 'unassigned'
  return 'assigned'
}

export interface DispatchBoardData {
  jobs: DispatchJob[]
  technicians: DispatchTech[]
  day: OperatingDay
}

/**
 * The board. This is the single source of truth for "the jobs on today's
 * board" — the dispatch page and the technicians page both render from this
 * one query, so an assignment made on either is the same row on both.
 */
export const getDispatchBoard = cache(async (): Promise<DispatchBoardData> => {
  const companyId = await getCompanyId()
  const day = await getOperatingDay(companyId)
  const { start, end } = day

  const [rows, techs] = await Promise.all([
    prisma.job.findMany({
      where: { companyId, scheduledAt: { gte: start, lt: end }, status: { not: 'CANCELLED' } },
      include: { customer: { select: { name: true } } },
      orderBy: { scheduledAt: 'asc' },
    }),
    prisma.technician.findMany({ where: { companyId }, orderBy: { createdAt: 'asc' } }),
  ])

  const jobs: DispatchJob[] = rows.map(j => {
    const duration = DURATION_MINUTES[j.category]
    return {
      id: j.id,
      number: j.number,
      customer: j.customer.name,
      address: j.address,
      serviceType: j.serviceType,
      category: categoryLabel(j.category),
      rawCategory: j.category,
      isEmergency: j.category === 'EMERGENCY',
      timeLabel: j.timeLabel,
      scheduledAt: j.scheduledAt.toISOString(),
      endsAt: new Date(j.scheduledAt.getTime() + duration * 60000).toISOString(),
      durationMinutes: duration,
      amount: num(j.amount),
      technicianId: j.technicianId,
      state: dispatchState(j.status, j.technicianId),
      status: j.status,
      notes: j.notes,
      lastAssignedFrom: j.lastAssignedFrom,
      lastAssignedAt: j.lastAssignedAt?.toISOString() ?? null,
      reassignCount: j.reassignCount,
      conflictsWith: [],
    }
  })

  // Overlap detection: same tech, same day, intersecting time windows. Finished
  // work can't conflict — the tech is already off it.
  for (const tech of techs) {
    const assigned = jobs.filter(
      j => j.technicianId === tech.id && j.state !== 'completed' && j.state !== 'unassigned',
    )
    for (let a = 0; a < assigned.length; a++) {
      for (let b = a + 1; b < assigned.length; b++) {
        const x = assigned[a]
        const y = assigned[b]
        const overlap =
          new Date(x.scheduledAt) < new Date(y.endsAt) && new Date(y.scheduledAt) < new Date(x.endsAt)
        if (overlap) {
          x.conflictsWith.push(y.number)
          y.conflictsWith.push(x.number)
        }
      }
    }
  }

  return {
    jobs,
    technicians: techs.map<DispatchTech>(t => ({
      id: t.id,
      name: t.name,
      initials: t.initials,
      color: t.color,
      phone: t.phone,
      status: deriveTechState(snapshotsFor(jobs, t.id), t.status === 'OFF_DUTY').status,
      offDuty: t.status === 'OFF_DUTY',
      specialties: t.specialties,
    })),
    day,
  }
})

/** The shape the status rule reads, pulled out of the board's own job list. */
export function snapshotsFor(jobs: DispatchJob[], technicianId: string): TechJobSnapshot[] {
  return jobs
    .filter(j => j.technicianId === technicianId)
    .map(j => ({
      id: j.id,
      number: j.number,
      serviceType: j.serviceType,
      address: j.address,
      status: j.status,
      scheduledAt: j.scheduledAt,
    }))
}
