'use client'

import { useEffect, useRef, useState } from 'react'
import { X, Phone, Mail, Star, Wrench, AlertTriangle, Clock, MapPin } from 'lucide-react'
import { cn, formatCurrency, avatarStyle } from '@/lib/utils'
import { formatDate } from '@/lib/format'
import { PERF_RANGES, callbackStyle } from '@/lib/perf'
import { techStatusBadge, jobStatusBadge } from '@/components/ui/Badge'
import AssignMenu from '@/components/technicians/AssignMenu'
import type { DispatchJob } from '@/lib/queries/dispatch'
import type { PerfRange, TechPerformanceRow, TechJobHistoryRow, TechnicianRow } from '@/lib/queries/people'
import type { AssignHandlers, TechLive } from '@/components/technicians/types'

interface Props extends AssignHandlers {
  live: TechLive
  /** All three ranges, from getTechnicianPerformanceAllRanges — no round trip. */
  performance: Record<PerfRange, TechPerformanceRow[]>
  history: TechJobHistoryRow[]
  queue: DispatchJob[]
  technicians: TechnicianRow[]
  dayLabel: string
  onClose: () => void
}

/** The six numbers an owner judges a tech on, same source as the Reports table. */
function metrics(row: TechPerformanceRow | undefined) {
  if (!row) return []
  return [
    { label: 'Revenue', value: formatCurrency(row.revenue), sub: 'billed, non-warranty' },
    {
      label: 'Avg Ticket',
      value: row.jobsCompleted > 0 ? formatCurrency(row.avgTicket) : '—',
      sub: 'revenue ÷ jobs',
    },
    {
      label: 'Callback Rate',
      value: row.jobsCompleted > 0 ? `${Math.round(row.callbackRate)}%` : '—',
      sub: `${row.callbacks} of ${row.jobsCompleted} jobs`,
      className: callbackStyle(row.callbackRate, row.jobsCompleted),
      warn: row.callbackRate >= 6 && row.jobsCompleted > 0,
    },
    {
      label: 'Close Rate',
      value: row.quotesSent > 0 ? `${Math.round(row.closeRate)}%` : '—',
      sub: `${row.quotesWon} of ${row.quotesSent} quotes`,
    },
    { label: 'Jobs Completed', value: row.jobsCompleted.toLocaleString(), sub: 'in this range' },
    { label: 'Rating', value: row.rating.toFixed(1), sub: 'customer average, lifetime' },
  ]
}

export default function TechProfile({
  live,
  performance,
  history,
  queue,
  technicians,
  dayLabel,
  onAssign,
  pending,
  onClose,
}: Props) {
  const [range, setRange] = useState<PerfRange>('90d')
  const panel = useRef<HTMLDivElement>(null)
  const tech = live.tech

  // Escape closes, and the panel takes focus so a keyboard user lands inside it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    panel.current?.focus()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  const row = performance[range].find(r => r.id === tech.id)

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-gray-900/40 p-0 sm:p-6 backdrop-blur-[2px]"
      onClick={e => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={`${tech.name} — technician profile`}
        tabIndex={-1}
        className="w-full max-w-3xl bg-white sm:rounded-2xl border border-gray-100 shadow-xl outline-none my-0 sm:my-4 animate-fade-in"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-gray-100 flex items-start gap-4 sticky top-0 bg-white sm:rounded-t-2xl z-10">
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center text-white text-base font-bold flex-shrink-0"
            style={avatarStyle(tech.color)}
          >
            {tech.initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-semibold text-gray-900">{tech.name}</h2>
              {techStatusBadge(live.status)}
            </div>
            <p className="text-sm text-gray-600 mt-0.5">
              <Star size={11} className="inline text-amber-400 fill-amber-400 mr-1 -mt-0.5" />
              {tech.rating.toFixed(1)} · {tech.lifetimeJobs.toLocaleString()} lifetime jobs
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close profile"
            className="flex items-center justify-center w-11 h-11 rounded-xl text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors flex-shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Contact + specialties */}
          <div className="flex flex-wrap items-center gap-2">
            {tech.phone && (
              <a
                href={`tel:${tech.phone}`}
                className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 px-3 py-2 rounded-xl transition-colors"
              >
                <Phone size={13} /> {tech.phone}
              </a>
            )}
            {tech.email && (
              <a
                href={`mailto:${tech.email}`}
                className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 px-3 py-2 rounded-xl transition-colors"
              >
                <Mail size={13} /> {tech.email}
              </a>
            )}
            {tech.specialties.map(s => (
              <span
                key={s}
                className="inline-flex items-center gap-1 text-xs font-medium text-gray-600 bg-gray-100 rounded-lg px-2 py-1.5"
              >
                <Wrench size={9} /> {s}
              </span>
            ))}
          </div>

          {/* Performance — same query that feeds the Reports table */}
          <section>
            <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
              <h3 className="font-semibold text-gray-900">Performance</h3>
              <div className="flex gap-1 bg-gray-50 border border-gray-100 rounded-xl p-1">
                {PERF_RANGES.map(r => (
                  <button
                    key={r.key}
                    onClick={() => setRange(r.key)}
                    className={cn(
                      'px-3.5 py-2 rounded-lg text-sm font-semibold transition-all whitespace-nowrap',
                      range === r.key
                        ? 'bg-gray-900 text-white shadow-sm'
                        : 'text-gray-500 hover:text-gray-700 hover:bg-white',
                    )}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {metrics(row).map(m => (
                <div key={m.label} className="bg-gray-50 rounded-xl px-3.5 py-3">
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{m.label}</p>
                  <p
                    className={cn(
                      'text-lg font-semibold mt-1 inline-flex items-center gap-1',
                      m.className ?? 'text-gray-900',
                    )}
                  >
                    {m.warn && <AlertTriangle size={13} />}
                    {m.value}
                  </p>
                  <p className="text-xs text-gray-500">{m.sub}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Today's board + assignment */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Schedule · {dayLabel}</h3>
              {live.jobs.length === 0 ? (
                <p className="text-sm text-gray-500 bg-gray-50 rounded-xl px-3.5 py-3">
                  Nothing on the board — assign a waiting job to put {tech.name.split(' ')[0]} to work.
                </p>
              ) : (
                <ul className="space-y-2">
                  {live.jobs.map(j => (
                    <li key={j.id} className="border border-gray-150 rounded-xl px-3.5 py-2.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-mono text-gray-500">{j.number}</span>
                        <span className="text-sm font-medium text-gray-900">{j.customer}</span>
                        <span className="ml-auto">{jobStatusBadge(j.state === 'unassigned' ? 'pending' : j.state)}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1 flex-wrap text-xs text-gray-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock size={12} /> {j.timeLabel}
                        </span>
                        <span>{j.serviceType}</span>
                        {j.address && (
                          <span className="inline-flex items-center gap-1 truncate max-w-[160px]">
                            <MapPin size={12} /> {j.address.split(',')[0]}
                          </span>
                        )}
                        {j.amount > 0 && (
                          <span className="font-medium text-gray-600">{formatCurrency(j.amount)}</span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Dispatch</h3>
              <AssignMenu
                live={live}
                queue={queue}
                technicians={technicians}
                onAssign={onAssign}
                pending={pending}
              />
              <p className="text-xs text-gray-500 mt-2">
                Saves to the job itself — the dispatch board shows the same change.
              </p>
            </div>
          </section>

          {/* Recent history */}
          <section>
            <h3 className="font-semibold text-gray-900 mb-2">Recent jobs</h3>
            <div className="scroll-x border border-gray-100 rounded-xl">
              <table className="w-full min-w-[520px]">
                <thead>
                  <tr className="border-b border-gray-100">
                    {['Date', 'Customer', 'Type', 'Status', 'Amount'].map((h, i) => (
                      <th
                        key={h}
                        className={cn(
                          'px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wider first:pl-4 last:pr-4',
                          i === 4 ? 'text-right' : 'text-left',
                        )}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {history.map(j => (
                    <tr key={j.id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="pl-4 pr-4 py-2.5 text-sm text-gray-600 whitespace-nowrap">
                        {formatDate(j.completedAt ?? j.scheduledAt)}
                      </td>
                      <td className="px-4 py-2.5 text-sm text-gray-900">{j.customer}</td>
                      <td className="px-4 py-2.5 text-sm text-gray-600">
                        {j.serviceType}
                        {j.isCallback && (
                          <span className="ml-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded px-1.5 py-0.5">
                            callback
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5">{jobStatusBadge(j.status)}</td>
                      <td className="pr-4 pl-4 py-2.5 text-sm font-semibold text-gray-900 text-right whitespace-nowrap">
                        {j.amount > 0 ? formatCurrency(j.amount) : '—'}
                      </td>
                    </tr>
                  ))}
                  {history.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-sm text-gray-500">
                        No jobs on record for {tech.name} yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
