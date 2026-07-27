'use server'

import { revalidatePath } from 'next/cache'
import {
  connectQuickBooksAccount,
  syncQuickBooksAccount,
  disconnectQuickBooksAccount,
  type QuickBooksResult,
} from '@/lib/integrations/quickbooks'

/**
 * Server actions for the QuickBooks panel — deliberately thin.
 *
 * All integration behaviour lives in src/lib/integrations/quickbooks.ts, which
 * is the one file that changes when this goes from simulated to real. These
 * wrappers only do the Next-specific part: revalidate the dashboard.
 */

export type { QuickBooksResult }

export async function connectQuickBooks(): Promise<QuickBooksResult> {
  const result = await connectQuickBooksAccount()
  revalidatePath('/dashboard', 'layout')
  return result
}

export async function syncQuickBooksNow(): Promise<{ ok: boolean; lastSyncedAt: string }> {
  const result = await syncQuickBooksAccount()
  revalidatePath('/dashboard', 'layout')
  return result
}

export async function disconnectQuickBooks(): Promise<{ ok: boolean }> {
  const result = await disconnectQuickBooksAccount()
  revalidatePath('/dashboard', 'layout')
  return result
}
