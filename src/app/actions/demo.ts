'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { getCompanyId } from '@/lib/tenant'
import { resetDispatchBoard } from '@/lib/dispatch-sync'

/**
 * Puts the demo back to its opening state so the walkthrough can be run again:
 * QuickBooks disconnected, nothing synced, missed-call queue refilled and the
 * leads it created removed.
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
  ])

  // Put today's dispatch board back to its seeded layout, including the
  // unassigned emergency the walkthrough opens on.
  await resetDispatchBoard(companyId)

  revalidatePath('/dashboard', 'layout')
  return { ok: true }
}
