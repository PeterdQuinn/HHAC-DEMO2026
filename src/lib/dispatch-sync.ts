import type { JobStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'

function todayWindow() {
  const now = new Date()
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  return { start, end: new Date(start.getTime() + 86400000) }
}

/**
 * Keeps each tech's status badge honest about what they're actually on right
 * now, so the roster reflects the board instead of a stored guess.
 */
export async function syncTechnicianStatuses(companyId: string) {
  const { start, end } = todayWindow()

  const [techs, jobs] = await Promise.all([
    prisma.technician.findMany({ where: { companyId }, select: { id: true, status: true } }),
    prisma.job.findMany({
      where: { companyId, scheduledAt: { gte: start, lt: end }, status: { not: 'CANCELLED' } },
      select: { technicianId: true, status: true, number: true, serviceType: true, address: true },
    }),
  ])

  await Promise.all(
    techs.map(tech => {
      // Off-duty is a roster decision, not a dispatch one — leave it alone.
      if (tech.status === 'OFF_DUTY') return null

      const mine = jobs.filter(j => j.technicianId === tech.id)
      const onSite = mine.find(j => j.status === 'IN_PROGRESS')
      const enRoute = mine.find(j => j.status === 'EN_ROUTE')
      const assigned = mine.find(j => j.status === 'DISPATCHED')
      const active = onSite ?? enRoute ?? assigned

      const status = onSite ? 'ON_JOB' : enRoute ? 'EN_ROUTE' : assigned ? 'ON_JOB' : 'AVAILABLE'
      const currentJobRef = active
        ? `${active.number} — ${active.serviceType}${active.address ? ` at ${active.address.split(',')[0]}` : ''}`
        : null

      return prisma.technician.update({ where: { id: tech.id }, data: { status, currentJobRef } })
    }),
  )
}

/** Used by "Reset demo state" to put the board back to its seeded layout. */
export async function resetDispatchBoard(companyId: string) {
  const { start, end } = todayWindow()

  const jobs = await prisma.job.findMany({
    where: { companyId, scheduledAt: { gte: start, lt: end } },
    select: { id: true, baselineTechnicianId: true, baselineStatus: true },
  })

  await Promise.all(
    jobs
      .filter(j => j.baselineStatus !== null)
      .map(j =>
        prisma.job.update({
          where: { id: j.id },
          data: {
            technicianId: j.baselineTechnicianId,
            status: j.baselineStatus!,
            lastAssignedFrom: null,
            lastAssignedAt: null,
            reassignCount: 0,
          },
        }),
      ),
  )

  await syncTechnicianStatuses(companyId)
}
