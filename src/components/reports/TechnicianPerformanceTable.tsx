'use client'

import { useMemo, useState } from 'react'
import { ChevronUp, ChevronDown, Star, AlertTriangle } from 'lucide-react'
import { cn, formatCurrency } from '@/lib/utils'
import type { PerfRange, TechPerformanceRow } from '@/lib/queries/people'

type SortKey = keyof Pick<
  TechPerformanceRow,
  'name' | 'revenue' | 'avgTicket' | 'callbackRate' | 'closeRate' | 'jobsCompleted' | 'rating'
>

const RANGES: { key: PerfRange; label: string }[] = [
  { key: 'month', label: 'This Month' },
  { key: '90d', label: 'Last 90 Days' },
  { key: 'lifetime', label: 'Lifetime' },
]

const COLUMNS: {
  key: SortKey
  label: string
  hint: string
  align: 'left' | 'right'
  /** Ascending is the "good" direction for callbacks — fewer is better. */
  lowerIsBetter?: boolean
}[] = [
  { key: 'name', label: 'Technician', hint: 'Name and primary specialty', align: 'left' },
  { key: 'revenue', label: 'Revenue Generated', hint: 'Billed work completed in range', align: 'right' },
  { key: 'avgTicket', label: 'Avg Ticket', hint: 'Revenue ÷ jobs completed', align: 'right' },
  { key: 'callbackRate', label: 'Callback Rate', hint: 'Warranty rework on their jobs — lower is better', align: 'right', lowerIsBetter: true },
  { key: 'closeRate', label: 'Close Rate', hint: 'Quotes accepted ÷ quotes presented', align: 'right' },
  { key: 'jobsCompleted', label: 'Jobs Completed', hint: 'Billable jobs finished in range', align: 'right' },
  { key: 'rating', label: 'Rating', hint: 'Average customer rating (lifetime)', align: 'right' },
]

/** Callback rate is the one number an owner scans for trouble. */
function callbackStyle(rate: number, jobs: number): string {
  if (jobs === 0) return 'text-gray-300'
  if (rate >= 6) return 'text-red-600 font-semibold'
  if (rate >= 3.5) return 'text-amber-600 font-medium'
  return 'text-emerald-600 font-medium'
}

export default function TechnicianPerformanceTable({
  data,
}: {
  data: Record<PerfRange, TechPerformanceRow[]>
}) {
  const [range, setRange] = useState<PerfRange>('90d')
  const [sortKey, setSortKey] = useState<SortKey>('revenue')
  const [dir, setDir] = useState<'asc' | 'desc'>('desc')

  const rows = useMemo(() => {
    const factor = dir === 'asc' ? 1 : -1
    return [...data[range]].sort((a, b) => {
      if (sortKey === 'name') return a.name.localeCompare(b.name) * factor
      return (a[sortKey] - b[sortKey]) * factor
    })
  }, [data, range, sortKey, dir])

  const toggle = (key: SortKey) => {
    if (key === sortKey) {
      setDir(d => (d === 'asc' ? 'desc' : 'asc'))
      return
    }
    setSortKey(key)
    // Open each column on its most useful side: best-first for money, and
    // lowest-first for callbacks, where low is the good news.
    const col = COLUMNS.find(c => c.key === key)
    setDir(key === 'name' || col?.lowerIsBetter ? 'asc' : 'desc')
  }

  const totalRevenue = rows.reduce((a, r) => a + r.revenue, 0)
  const totalJobs = rows.reduce((a, r) => a + r.jobsCompleted, 0)
  const totalCallbacks = rows.reduce((a, r) => a + r.callbacks, 0)
  const shopCallbackRate = totalJobs > 0 ? (totalCallbacks / totalJobs) * 100 : 0

  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-50 flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h3 className="font-semibold text-gray-900">Technician Performance</h3>
          <p className="text-sm text-gray-500 mt-0.5">
            {formatCurrency(totalRevenue)} across {totalJobs.toLocaleString()} jobs · shop callback rate{' '}
            <span className={callbackStyle(shopCallbackRate, totalJobs)}>{Math.round(shopCallbackRate)}%</span>
          </p>
        </div>

        <div className="flex gap-1 bg-gray-50 border border-gray-100 rounded-xl p-1">
          {RANGES.map(r => (
            <button
              key={r.key}
              onClick={() => setRange(r.key)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap',
                range === r.key ? 'bg-gray-900 text-white shadow-sm' : 'text-gray-500 hover:text-gray-700 hover:bg-white',
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[840px]">
          <thead>
            <tr className="border-b border-gray-100">
              {COLUMNS.map(col => {
                const active = sortKey === col.key
                return (
                  <th
                    key={col.key}
                    title={col.hint}
                    className={cn(
                      'px-4 py-3 text-xs font-semibold uppercase tracking-wider first:pl-5 last:pr-5',
                      col.align === 'right' ? 'text-right' : 'text-left',
                      active ? 'text-gray-900' : 'text-gray-400',
                    )}
                  >
                    <button
                      onClick={() => toggle(col.key)}
                      className={cn(
                        'inline-flex items-center gap-1 hover:text-gray-700 transition-colors',
                        col.align === 'right' && 'flex-row-reverse',
                      )}
                    >
                      <span className={cn('flex flex-col -space-y-1', active ? 'opacity-100' : 'opacity-25')}>
                        <ChevronUp size={9} className={active && dir === 'asc' ? 'text-brand' : ''} />
                        <ChevronDown size={9} className={active && dir === 'desc' ? 'text-brand' : ''} />
                      </span>
                      {col.label}
                    </button>
                  </th>
                )
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-50">
            {rows.map(t => (
              <tr key={t.id} className="hover:bg-gray-50/70 transition-colors">
                <td className="pl-5 pr-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                      style={{ backgroundColor: t.color }}
                    >
                      {t.initials}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900">{t.name}</p>
                      <p className="text-xs text-gray-400">{t.specialty}</p>
                    </div>
                  </div>
                </td>

                <td className="px-4 py-3.5 text-right">
                  <p className="text-sm font-semibold text-gray-900">{formatCurrency(t.revenue)}</p>
                  {totalRevenue > 0 && (
                    <p className="text-[11px] text-gray-400">
                      {Math.round((t.revenue / totalRevenue) * 100)}% of shop
                    </p>
                  )}
                </td>

                <td className="px-4 py-3.5 text-right text-sm text-gray-700">
                  {t.jobsCompleted > 0 ? formatCurrency(t.avgTicket) : <span className="text-gray-300">—</span>}
                </td>

                <td className="px-4 py-3.5 text-right">
                  <span className={cn('text-sm inline-flex items-center gap-1 justify-end', callbackStyle(t.callbackRate, t.jobsCompleted))}>
                    {t.callbackRate >= 6 && t.jobsCompleted > 0 && <AlertTriangle size={11} />}
                    {t.jobsCompleted > 0 ? `${Math.round(t.callbackRate)}%` : '—'}
                  </span>
                  {t.jobsCompleted > 0 && (
                    <p className="text-[11px] text-gray-400">
                      {t.callbacks} of {t.jobsCompleted}
                    </p>
                  )}
                </td>

                <td className="px-4 py-3.5 text-right">
                  <p className="text-sm text-gray-700">
                    {t.quotesSent > 0 ? `${Math.round(t.closeRate)}%` : <span className="text-gray-300">—</span>}
                  </p>
                  {t.quotesSent > 0 && (
                    <p className="text-[11px] text-gray-400">
                      {t.quotesWon} of {t.quotesSent}
                    </p>
                  )}
                </td>

                <td className="px-4 py-3.5 text-right text-sm text-gray-700">
                  {t.jobsCompleted.toLocaleString()}
                </td>

                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-1 justify-end">
                    <Star size={11} className="text-amber-400 fill-amber-400" />
                    <span className="text-sm text-gray-700">{t.rating.toFixed(1)}</span>
                  </div>
                </td>
              </tr>
            ))}

            {rows.every(r => r.jobsCompleted === 0) && (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-sm text-gray-400">
                  No completed work in this range yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="px-5 py-3 border-t border-gray-50 flex items-center justify-between flex-wrap gap-2">
        <p className="text-[11px] text-gray-400">
          Callback = warranty return visit to the same customer and service type within 30 days, charged
          against the tech who did the original job.
        </p>
        <p className="text-[11px] text-gray-400">Sorted by {COLUMNS.find(c => c.key === sortKey)?.label} ({dir})</p>
      </div>
    </div>
  )
}
