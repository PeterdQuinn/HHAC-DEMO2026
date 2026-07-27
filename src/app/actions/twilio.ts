'use server'

import { revalidatePath } from 'next/cache'
import {
  captureNextMissedCall,
  convertMissedCallToCustomer,
  type ConvertedLead,
  type MissedCallEvent,
} from '@/lib/integrations/twilio'

/**
 * Server actions for the missed-call walkthrough — deliberately thin.
 *
 * All integration behaviour lives in src/lib/integrations/twilio.ts, which is
 * the one file that changes when this goes from simulated to real. These
 * wrappers only do the Next-specific part: revalidate the dashboard.
 */

export type { MissedCallEvent, ConvertedLead }

/** Step 1 — a call comes in unanswered and the auto-responder fires. */
export async function receiveMissedCall(): Promise<MissedCallEvent | null> {
  const event = await captureNextMissedCall()
  revalidatePath('/dashboard', 'layout')
  return event
}

/** Step 2 — the caller replies and becomes a customer record. */
export async function convertMissedCallToLead(missedCallId: string): Promise<ConvertedLead | null> {
  const lead = await convertMissedCallToCustomer(missedCallId)
  revalidatePath('/dashboard', 'layout')
  return lead
}
