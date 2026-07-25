import { cache } from 'react'
import { prisma } from '@/lib/prisma'
import { getCompanyId } from '@/lib/tenant'

export interface MissedCallRow {
  id: string
  callerName: string
  callerPhone: string
  callerAddress: string | null
  reason: string | null
  receivedAt: string
  autoTextSentAt: string | null
  autoTextBody: string | null
  status: 'missed' | 'text-sent' | 'converted'
  customerId: string | null
}

const statusLabels = {
  MISSED: 'missed',
  TEXT_SENT: 'text-sent',
  CONVERTED: 'converted',
} as const

export const getMissedCalls = cache(async (): Promise<MissedCallRow[]> => {
  const companyId = await getCompanyId()
  const rows = await prisma.missedCall.findMany({
    where: { companyId },
    orderBy: [{ status: 'asc' }, { receivedAt: 'desc' }],
    take: 20,
  })

  return rows.map(c => ({
    id: c.id,
    callerName: c.callerName,
    callerPhone: c.callerPhone,
    callerAddress: c.callerAddress,
    reason: c.reason,
    receivedAt: c.receivedAt.toISOString(),
    autoTextSentAt: c.autoTextSentAt?.toISOString() ?? null,
    autoTextBody: c.autoTextBody,
    status: statusLabels[c.status],
    customerId: c.customerId,
  }))
})

export const getMissedCallSummary = cache(async () => {
  const companyId = await getCompanyId()
  const [queued, converted, recent] = await Promise.all([
    prisma.missedCall.count({ where: { companyId, status: 'MISSED' } }),
    prisma.missedCall.count({ where: { companyId, status: 'CONVERTED' } }),
    prisma.missedCall.findMany({
      where: { companyId, status: 'CONVERTED' },
      orderBy: { updatedAt: 'desc' },
      take: 4,
      select: { id: true, callerName: true, callerPhone: true, reason: true, updatedAt: true },
    }),
  ])

  return {
    queued,
    converted,
    recent: recent.map(r => ({
      id: r.id,
      callerName: r.callerName,
      callerPhone: r.callerPhone,
      reason: r.reason,
      at: r.updatedAt.toISOString(),
    })),
  }
})
