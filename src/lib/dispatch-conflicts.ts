import type { DispatchState } from '@/lib/queries/dispatch'

/**
 * Double-booking detection — one rule, run in two places.
 *
 * The server computes it for the board it sends down; the board re-runs the
 * same function over its optimistic state so the warning appears the instant a
 * job is dropped on an already-booked tech, instead of waiting for the next
 * refresh. Keeping it here means the two can't drift apart.
 *
 * Finished work can't conflict — the tech is already off it — and a job in the
 * queue belongs to nobody, so neither takes part.
 */

export interface ConflictCandidate {
  id: string
  number: string
  technicianId: string | null
  state: DispatchState
  /** ISO timestamps; the window is [scheduledAt, endsAt). */
  scheduledAt: string
  endsAt: string
}

/** jobId → the job numbers it overlaps with on the same tech's schedule. */
export function computeConflicts(jobs: ConflictCandidate[]): Map<string, string[]> {
  const conflicts = new Map<string, string[]>()

  const byTech = new Map<string, ConflictCandidate[]>()
  for (const job of jobs) {
    if (!job.technicianId || job.state === 'completed' || job.state === 'unassigned') continue
    const list = byTech.get(job.technicianId)
    if (list) list.push(job)
    else byTech.set(job.technicianId, [job])
  }

  const add = (id: string, number: string) => {
    const existing = conflicts.get(id)
    if (existing) existing.push(number)
    else conflicts.set(id, [number])
  }

  for (const list of byTech.values()) {
    for (let a = 0; a < list.length; a++) {
      for (let b = a + 1; b < list.length; b++) {
        const x = list[a]
        const y = list[b]
        // Touching windows (one ends exactly as the next starts) are fine.
        const overlap =
          new Date(x.scheduledAt) < new Date(y.endsAt) && new Date(y.scheduledAt) < new Date(x.endsAt)
        if (overlap) {
          add(x.id, y.number)
          add(y.id, x.number)
        }
      }
    }
  }

  return conflicts
}
