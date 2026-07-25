'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { getCompany, getCompanyId } from '@/lib/tenant'

/**
 * DEMO ACTION ONLY — simulated Twilio missed-call capture.
 *
 * No Twilio account, no webhook, no SMS is sent. The flow walks a seeded
 * missed call through the same states a real integration would produce, so the
 * dashboard visibly reacts: call logged → auto-text sent → lead created.
 *
 * A production build swaps step one for a Twilio status-callback webhook and
 * step two for a Messages API call. The database transitions stay identical.
 */

export interface MissedCallEvent {
  id: string
  callerName: string
  callerPhone: string
  callerAddress: string | null
  reason: string | null
  autoTextBody: string
  receivedAt: string
}

/** Step 1 — a call comes in unanswered and the auto-responder fires. */
export async function receiveMissedCall(): Promise<MissedCallEvent | null> {
  const company = await getCompany()
  const now = new Date()

  const next = await prisma.missedCall.findFirst({
    where: { companyId: company.id, status: 'MISSED' },
    orderBy: { receivedAt: 'desc' },
  })

  if (!next) return null

  const body =
    next.autoTextBody ??
    `Hi! This is ${company.name}. Sorry we missed your call — reply here and a dispatcher will text you right back.`

  const updated = await prisma.missedCall.update({
    where: { id: next.id },
    data: { status: 'TEXT_SENT', autoTextSentAt: now, autoTextBody: body, receivedAt: now },
  })

  revalidatePath('/dashboard', 'layout')

  return {
    id: updated.id,
    callerName: updated.callerName,
    callerPhone: updated.callerPhone,
    callerAddress: updated.callerAddress,
    reason: updated.reason,
    autoTextBody: body,
    receivedAt: updated.receivedAt.toISOString(),
  }
}

export interface ConvertedLead {
  customerId: string
  name: string
  phone: string
  address: string | null
}

/** Step 2 — the caller replies and becomes a customer record. */
export async function convertMissedCallToLead(missedCallId: string): Promise<ConvertedLead | null> {
  const companyId = await getCompanyId()

  const call = await prisma.missedCall.findFirst({
    where: { id: missedCallId, companyId },
  })
  if (!call) return null

  // Already converted — hand back the existing lead rather than duplicating it.
  if (call.customerId) {
    const existing = await prisma.customer.findUnique({ where: { id: call.customerId } })
    if (existing) {
      return {
        customerId: existing.id,
        name: existing.name,
        phone: existing.phone ?? call.callerPhone,
        address: existing.address,
      }
    }
  }

  const customer = await prisma.customer.create({
    data: {
      companyId,
      name: call.callerName,
      phone: call.callerPhone,
      address: call.callerAddress,
      city: call.callerAddress?.split(', ').pop() ?? null,
      membership: false,
      source: 'missed-call',
      notes: call.reason ? `Inbound missed call — ${call.reason}` : 'Inbound missed call',
    },
  })

  await prisma.missedCall.update({
    where: { id: call.id },
    data: { status: 'CONVERTED', customerId: customer.id },
  })

  revalidatePath('/dashboard', 'layout')

  return {
    customerId: customer.id,
    name: customer.name,
    phone: customer.phone ?? call.callerPhone,
    address: customer.address,
  }
}
