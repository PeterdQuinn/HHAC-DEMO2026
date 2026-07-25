'use server'

import { revalidatePath } from 'next/cache'
import type { JobStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getCompanyId } from '@/lib/tenant'
import { syncTechnicianStatuses } from '@/lib/dispatch-sync'

/**
 * Real dispatch writes — not a demo action. Assigning, reassigning and
 * unassigning all persist to Job, so the board survives a refresh and the
 * change flows through to reports.
 */

export interface DispatchResult {
  ok: boolean
  error?: string
}

/**
 * Assign a job to a tech, move it between techs, or send it back to the queue
 * by passing technicianId = null.
 */
export async function assignJob(jobId: string, technicianId: string | null): Promise<DispatchResult> {
  const companyId = await getCompanyId()

  const job = await prisma.job.findFirst({
    where: { id: jobId, companyId },
    include: { technician: { select: { id: true, name: true } } },
  })
  if (!job) return { ok: false, error: 'Job not found' }
  if (job.status === 'COMPLETED') return { ok: false, error: 'Completed jobs cannot be reassigned' }

  // No-op — don't burn a reassignment on dropping a job where it already is.
  if (job.technicianId === technicianId) return { ok: true }

  if (technicianId) {
    const tech = await prisma.technician.findFirst({ where: { id: technicianId, companyId } })
    if (!tech) return { ok: false, error: 'Technician not found' }
  }

  const movedFrom = job.technician?.name ?? null

  await prisma.job.update({
    where: { id: jobId },
    data: {
      technicianId,
      // Pulling a tech off a job returns it to the queue rather than leaving it
      // in a dispatched state with nobody on it.
      status: technicianId ? (job.status === 'PENDING' ? 'DISPATCHED' : job.status) : 'PENDING',
      lastAssignedFrom: movedFrom,
      lastAssignedAt: movedFrom || technicianId ? new Date() : null,
      reassignCount: movedFrom ? { increment: 1 } : job.reassignCount,
    },
  })

  await syncTechnicianStatuses(companyId)
  revalidatePath('/dashboard', 'layout')
  return { ok: true }
}

/** Advance a job through Assigned → En Route → On Site → Completed. */
export async function setJobState(jobId: string, status: JobStatus): Promise<DispatchResult> {
  const companyId = await getCompanyId()

  const job = await prisma.job.findFirst({ where: { id: jobId, companyId } })
  if (!job) return { ok: false, error: 'Job not found' }
  if (!job.technicianId && status !== 'PENDING') {
    return { ok: false, error: 'Assign a technician before moving this job forward' }
  }

  await prisma.job.update({
    where: { id: jobId },
    data: {
      status,
      completedAt: status === 'COMPLETED' ? (job.completedAt ?? new Date()) : job.completedAt,
    },
  })

  await syncTechnicianStatuses(companyId)
  revalidatePath('/dashboard', 'layout')
  return { ok: true }
}
