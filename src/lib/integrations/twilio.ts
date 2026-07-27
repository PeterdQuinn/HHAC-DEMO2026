import { prisma } from '@/lib/prisma'
import { getCompany, getCompanyId } from '@/lib/tenant'

/**
 * TWILIO / MISSED-CALL CAPTURE — SIMULATED INTEGRATION (single swap point)
 * ---------------------------------------------------------------------------
 * WHAT THIS DOES NOW: no Twilio account, no webhook, no SMS is sent. The flow
 * walks a seeded `missed_calls` row through the same states a real integration
 * would produce — call logged → auto-text sent → lead created — writing real
 * rows at every step so the dashboard visibly reacts.
 *
 * GOING REAL — replace the bodies below and nothing else in the app changes.
 * The database transitions stay identical; only who triggers them moves.
 *
 *   Inbound   Twilio Voice webhook on the tracking number. Point the number's
 *             "A call comes in" / status-callback at an API route
 *             (e.g. app/api/twilio/voice/route.ts) that creates the MissedCall
 *             row when the call ends unanswered (CallStatus=no-answer|busy).
 *             Verify the X-Twilio-Signature header before trusting the body.
 *   Outbound  POST https://api.twilio.com/2010-04-01/Accounts/{SID}/Messages.json
 *             Basic auth: Account SID + Auth Token. Body: To, From, Body.
 *             That call replaces the "auto-text sent" step below.
 *   Replies   Inbound SMS webhook → match on phone number → the same
 *             convertMissedCallToCustomer() below turns a reply into a lead.
 *   Env vars  TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER,
 *             TWILIO_WEBHOOK_SECRET (see .env.example).
 * ---------------------------------------------------------------------------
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

/**
 * Step 1 — a call comes in unanswered and the auto-responder fires.
 *
 * Real build: this is two halves — the voice webhook writes the row, the
 * Messages API call sends the text. Both end in the same update below.
 */
export async function captureNextMissedCall(): Promise<MissedCallEvent | null> {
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

  // Real build: await sendSms({ to: next.callerPhone, body }) before this update,
  // and store the returned message SID alongside the row.
  const updated = await prisma.missedCall.update({
    where: { id: next.id },
    data: { status: 'TEXT_SENT', autoTextSentAt: now, autoTextBody: body, receivedAt: now },
  })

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
export async function convertMissedCallToCustomer(missedCallId: string): Promise<ConvertedLead | null> {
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

  return {
    customerId: customer.id,
    name: customer.name,
    phone: customer.phone ?? call.callerPhone,
    address: customer.address,
  }
}
