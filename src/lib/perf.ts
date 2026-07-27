import type { PerfRange } from '@/lib/queries/people'

/**
 * Shared presentation rules for technician performance, so the Reports table
 * and a technician's profile grade the same number the same way.
 */

export const PERF_RANGES: { key: PerfRange; label: string }[] = [
  { key: 'month', label: 'This Month' },
  { key: '90d', label: 'Last 90 Days' },
  { key: 'lifetime', label: 'Lifetime' },
]

/** Callback rate is the one number an owner scans for trouble. */
export function callbackStyle(rate: number, jobs: number): string {
  if (jobs === 0) return 'text-gray-400'
  if (rate >= 6) return 'text-red-600 font-semibold'
  if (rate >= 3.5) return 'text-amber-700 font-medium'
  return 'text-emerald-700 font-medium'
}
