import type { DispatchJob } from '@/lib/queries/dispatch'
import type { TechnicianRow } from '@/lib/queries/people'
import type { TechLiveState } from '@/lib/tech-status'

/**
 * A technician plus what they are doing right now, derived on the client from
 * the same board jobs the dispatch page renders — so an optimistic assignment
 * updates the badge, the counters and the current-job line together.
 */
export interface TechLive extends TechLiveState {
  tech: TechnicianRow
  /** This tech's jobs on the operating day, earliest first. */
  jobs: DispatchJob[]
  todayJobs: number
  todayRevenue: number
}

export interface AssignHandlers {
  onAssign: (jobId: string, technicianId: string | null) => void
  pending: boolean
}
