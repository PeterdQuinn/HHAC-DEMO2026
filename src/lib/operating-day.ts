import { cache } from 'react'
import { prisma } from '@/lib/prisma'

/**
 * The day the operation is actually working.
 *
 * Everything that says "today" — the dispatch board, the technician roster,
 * the Overview counters — resolves its window here, so the pages can't
 * disagree about which jobs are current.
 *
 * Normally that's the real calendar day. But a demo database is seeded once
 * and then looked at days later, and a hard "today" filter answers with an
 * empty board while fourteen real jobs sit one day back. That reads as broken
 * software, not as stale data. So when today has no work on the calendar we
 * fall back to the most recent day that does (or the next upcoming one, if the
 * data is entirely in the future) and say so in the UI rather than silently
 * showing nothing.
 */

const DAY = 86400000

export interface OperatingDay {
  /** Inclusive UTC start of the day being shown. */
  start: Date
  /** Exclusive UTC end. */
  end: Date
  /** Previous day's window, for the "vs yesterday" comparisons. */
  previousStart: Date
  /** True when this is the real calendar day; false when we fell back. */
  isToday: boolean
  /** "2026-07-25" — the day being shown. */
  key: string
}

export function utcDayStart(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
}

function build(start: Date, isToday: boolean): OperatingDay {
  return {
    start,
    end: new Date(start.getTime() + DAY),
    previousStart: new Date(start.getTime() - DAY),
    isToday,
    key: start.toISOString().slice(0, 10),
  }
}

export const getOperatingDay = cache(async (companyId: string): Promise<OperatingDay> => {
  const todayStart = utcDayStart(new Date())
  const todayEnd = new Date(todayStart.getTime() + DAY)

  const scheduledToday = await prisma.job.count({
    where: {
      companyId,
      scheduledAt: { gte: todayStart, lt: todayEnd },
      status: { not: 'CANCELLED' },
    },
  })
  if (scheduledToday > 0) return build(todayStart, true)

  // Nothing on the books today. Prefer the most recent day with work — that's
  // the board someone was last looking at — and only look forward if the whole
  // schedule is ahead of us.
  const previous = await prisma.job.findFirst({
    where: { companyId, scheduledAt: { lt: todayStart }, status: { not: 'CANCELLED' } },
    orderBy: { scheduledAt: 'desc' },
    select: { scheduledAt: true },
  })
  const anchor =
    previous ??
    (await prisma.job.findFirst({
      where: { companyId, scheduledAt: { gte: todayEnd }, status: { not: 'CANCELLED' } },
      orderBy: { scheduledAt: 'asc' },
      select: { scheduledAt: true },
    }))

  // An empty company genuinely has nothing to show; today is the honest answer.
  if (!anchor) return build(todayStart, true)
  return build(utcDayStart(anchor.scheduledAt), false)
})

/** "Fri, Jul 25" — how the fallback day is labelled in the UI. */
export function operatingDayLabel(key: string): string {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
}
