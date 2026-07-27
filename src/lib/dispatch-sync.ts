import { prisma } from '@/lib/prisma'
import { getOperatingDay } from '@/lib/operating-day'
import { deriveTechState, type TechJobSnapshot } from '@/lib/tech-status'

/**
 * Keeps each tech's stored status honest about what they're actually on right
 * now. The rule itself lives in tech-status.ts and is shared with the read
 * path, so the column can never disagree with what the pages derive.
 */
export async function syncTechnicianStatuses(companyId: string) {
  const { start, end } = await getOperatingDay(companyId)

  const [techs, jobs] = await Promise.all([
    prisma.technician.findMany({ where: { companyId }, select: { id: true, status: true } }),
    prisma.job.findMany({
      where: { companyId, scheduledAt: { gte: start, lt: end }, status: { not: 'CANCELLED' } },
      select: {
        id: true,
        technicianId: true,
        status: true,
        number: true,
        serviceType: true,
        address: true,
        scheduledAt: true,
      },
    }),
  ])

  await Promise.all(
    techs.map(tech => {
      // Off-duty is a roster decision, not a dispatch one — leave it alone.
      if (tech.status === 'OFF_DUTY') return null

      const mine: TechJobSnapshot[] = jobs
        .filter(j => j.technicianId === tech.id)
        .map(j => ({
          id: j.id,
          number: j.number,
          serviceType: j.serviceType,
          address: j.address,
          status: j.status,
          scheduledAt: j.scheduledAt.toISOString(),
        }))

      const live = deriveTechState(mine, false)
      const status = live.status === 'en-route' ? 'EN_ROUTE' : live.status === 'on-job' ? 'ON_JOB' : 'AVAILABLE'

      return prisma.technician.update({
        where: { id: tech.id },
        data: { status, currentJobRef: live.currentJob },
      })
    }),
  )
}

/** Used by "Reset demo state" to put the board back to its seeded layout. */
export async function resetDispatchBoard(companyId: string) {
  const { start, end } = await getOperatingDay(companyId)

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
