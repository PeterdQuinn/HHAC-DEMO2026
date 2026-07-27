'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { getCompanyId } from '@/lib/tenant'
import { resetDispatchBoard } from '@/lib/dispatch-sync'
import { AUTOMATIONS, automationDefaults } from '@/lib/automations'

/**
 * Puts the demo back to its opening state so the walkthrough can be run again:
 * QuickBooks disconnected, nothing synced, missed-call queue refilled, the leads
 * it created removed, every automation switch back where it started, and every
 * record added live during the demo deleted.
 *
 * "Added live" means `demoCreated = true`, which the New Job / Add Customer /
 * Add Technician / New Invoice forms set on everything they write. Seeded rows
 * never carry the flag, so this can't touch the baseline data.
 */
export async function resetDemo(): Promise<{ ok: boolean }> {
  const companyId = await getCompanyId()

  await prisma.$transaction([
    prisma.integration.updateMany({
      where: { companyId, provider: 'quickbooks' },
      data: { status: 'disconnected', connectedAt: null, lastSyncedAt: null, accountName: null },
    }),
    prisma.invoice.updateMany({ where: { companyId }, data: { qbStatus: 'PENDING' } }),
    prisma.missedCall.updateMany({
      where: { companyId },
      data: { status: 'MISSED', autoTextSentAt: null, customerId: null },
    }),
    // Leads only exist because of the walkthrough, so they go with it.
    prisma.customer.deleteMany({ where: { companyId, source: 'missed-call' } }),

    // Automations go back to the switch positions and settings in the catalog,
    // so the next prospect sees the page the way it was designed to open.
    ...AUTOMATIONS.map(spec =>
      prisma.automation.updateMany({
        where: { companyId, key: spec.key },
        data: automationDefaults(spec),
      }),
    ),

    // Records created live in front of a prospect, deepest dependency first:
    // an invoice can point at a job, a job at a customer. Customers cascade to
    // anything left hanging off them; technicians only null out a job's tech,
    // which the board restore below then puts back to its seeded assignment.
    prisma.invoice.deleteMany({ where: { companyId, demoCreated: true } }),
    prisma.job.deleteMany({ where: { companyId, demoCreated: true } }),
    prisma.customer.deleteMany({ where: { companyId, demoCreated: true } }),
    prisma.technician.deleteMany({ where: { companyId, demoCreated: true } }),
  ])

  // Put today's dispatch board back to its seeded layout, including the
  // unassigned emergency the walkthrough opens on.
  await resetDispatchBoard(companyId)

  revalidatePath('/dashboard', 'layout')
  return { ok: true }
}
