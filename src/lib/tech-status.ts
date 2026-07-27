import type { JobStatus } from '@prisma/client'
import type { TechStatusLabel } from '@/lib/format'

/**
 * One definition of "what is this tech doing right now", derived from their
 * jobs on the operating day.
 *
 * Both the roster read path and the write path that stores Technician.status
 * call this, and the technicians page re-runs it on the client so an optimistic
 * assignment flips the badge the same way the server will. A tech can't show
 * "On Job" on one page and "Available" on another, because there is only one
 * rule and it always looks at the jobs.
 */

export interface TechJobSnapshot {
  id: string
  number: string
  serviceType: string
  address: string | null
  status: JobStatus
  scheduledAt: string
}

export interface TechLiveState {
  status: TechStatusLabel
  /** The job they're on — on-site first, then en route, then next dispatched. */
  activeJob: TechJobSnapshot | null
  /** "JOB-1043 — New Install at 1103 N Dobson Rd" */
  currentJob: string | null
  /** Jobs still to finish today. */
  activeCount: number
}

/** The one job that represents what a tech is doing, if any. */
export function activeJobOf(jobs: TechJobSnapshot[]): TechJobSnapshot | null {
  const byTime = [...jobs].sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))
  return (
    byTime.find(j => j.status === 'IN_PROGRESS') ??
    byTime.find(j => j.status === 'EN_ROUTE') ??
    byTime.find(j => j.status === 'DISPATCHED') ??
    null
  )
}

export function jobRefLabel(job: TechJobSnapshot): string {
  const where = job.address ? ` at ${job.address.split(',')[0]}` : ''
  return `${job.number} — ${job.serviceType}${where}`
}

/**
 * Off duty is a roster decision rather than a dispatch one, so it wins over
 * whatever the schedule says.
 */
export function deriveTechState(jobs: TechJobSnapshot[], offDuty: boolean): TechLiveState {
  const active = activeJobOf(jobs)
  const activeCount = jobs.filter(j => j.status !== 'COMPLETED' && j.status !== 'CANCELLED').length

  if (offDuty) {
    return { status: 'off-duty', activeJob: active, currentJob: active ? jobRefLabel(active) : null, activeCount }
  }

  const status: TechStatusLabel = !active ? 'available' : active.status === 'EN_ROUTE' ? 'en-route' : 'on-job'
  return {
    status,
    activeJob: active,
    currentJob: active ? jobRefLabel(active) : null,
    activeCount,
  }
}
