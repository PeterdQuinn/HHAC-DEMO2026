'use client'

import { useMemo, useOptimistic, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Phone, Star, Wrench, Loader2, ChevronRight, CalendarClock } from 'lucide-react'
import { cn, formatCurrency, avatarStyle } from '@/lib/utils'
import { techStatusBadge } from '@/components/ui/Badge'
import { assignJob } from '@/app/actions/dispatch'
import { deriveTechState } from '@/lib/tech-status'
import AssignMenu from '@/components/technicians/AssignMenu'
import TechProfile from '@/components/technicians/TechProfile'
import type { DispatchJob, DispatchState } from '@/lib/queries/dispatch'
import type {
  PerfRange,
  TechJobHistoryRow,
  TechnicianRow,
  TechPerformanceRow,
} from '@/lib/queries/people'
import type { TechLive } from '@/components/technicians/types'

interface Props {
  technicians: TechnicianRow[]
  /** The dispatch board's own jobs — the same rows /dashboard/dispatch renders. */
  jobs: DispatchJob[]
  performance: Record<PerfRange, TechPerformanceRow[]>
  history: Record<string, TechJobHistoryRow[]>
  dayLabel: string
  isToday: boolean
}

export default function TechniciansBoard({
  technicians,
  jobs,
  performance,
  history,
  dayLabel,
  isToday,
}: Props) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [openTechId, setOpenTechId] = useState<string | null>(null)

  // Mirrors what assignJob writes on the server, so the badge, the counters and
  // the current-job line all move the moment the dispatcher picks a name.
  const [optimisticJobs, applyMove] = useOptimistic(
    jobs,
    (state: DispatchJob[], move: { jobId: string; technicianId: string | null }) =>
      state.map(j => {
        if (j.id !== move.jobId) return j
        const status = move.technicianId
          ? j.status === 'PENDING'
            ? ('DISPATCHED' as const)
            : j.status
          : ('PENDING' as const)
        return {
          ...j,
          technicianId: move.technicianId,
          status,
          state: (move.technicianId
            ? j.state === 'unassigned'
              ? 'assigned'
              : j.state
            : 'unassigned') as DispatchState,
        }
      }),
  )

  const queue = useMemo(
    () =>
      optimisticJobs
        .filter(j => j.state === 'unassigned')
        .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt)),
    [optimisticJobs],
  )

  const live = useMemo<TechLive[]>(
    () =>
      technicians.map(tech => {
        const mine = optimisticJobs
          .filter(j => j.technicianId === tech.id)
          .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))

        const state = deriveTechState(
          mine.map(j => ({
            id: j.id,
            number: j.number,
            serviceType: j.serviceType,
            address: j.address,
            status: j.status,
            scheduledAt: j.scheduledAt,
          })),
          tech.offDuty,
        )

        return {
          ...state,
          tech,
          jobs: mine,
          todayJobs: mine.length,
          todayRevenue: mine.filter(j => j.status === 'COMPLETED').reduce((a, j) => a + j.amount, 0),
        }
      }),
    [technicians, optimisticJobs],
  )

  const onJob = live.filter(l => l.status === 'on-job')
  const enRoute = live.filter(l => l.status === 'en-route')
  const available = live.filter(l => l.status === 'available')
  const offDuty = live.filter(l => l.status === 'off-duty')
  const jobsToday = optimisticJobs.length
  const revenueToday = optimisticJobs
    .filter(j => j.status === 'COMPLETED')
    .reduce((a, j) => a + j.amount, 0)

  /** The same server action, and the same write, as the dispatch board. */
  const assign = (jobId: string, technicianId: string | null) => {
    setError(null)
    startTransition(async () => {
      applyMove({ jobId, technicianId })
      const res = await assignJob(jobId, technicianId)
      if (!res.ok) setError(res.error ?? 'Could not move that job')
      router.refresh()
    })
  }

  const openTech = live.find(l => l.tech.id === openTechId) ?? null

  const summary = [
    { label: 'On a Job', value: onJob.length, sub: 'working right now', tone: 'text-blue-700' },
    { label: 'En Route', value: enRoute.length, sub: 'driving to a call', tone: 'text-violet-700' },
    { label: 'Available', value: available.length, sub: 'ready to dispatch', tone: 'text-emerald-700' },
    { label: 'Waiting for a Tech', value: queue.length, sub: 'unassigned jobs', tone: queue.length > 0 ? 'text-brand-600' : 'text-gray-900' },
  ]

  return (
    <div className="space-y-5">
      {/* Summary bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {summary.map(s => (
          <div key={s.label} className="bg-white rounded-2xl border border-gray-100 p-4">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{s.label}</p>
            <p className={cn('text-2xl font-semibold mt-1', s.tone)}>{s.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{s.sub}</p>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-sm text-gray-600">
          <span className="font-semibold text-gray-900">
            {jobsToday} job{jobsToday === 1 ? '' : 's'} on the board
          </span>{' '}
          · {formatCurrency(revenueToday)} billed so far
          {offDuty.length > 0 && ` · ${offDuty.length} off duty`}
          {pending && (
            <span className="inline-flex items-center gap-1.5 ml-2 text-gray-600">
              <Loader2 size={14} className="animate-spin" /> saving…
            </span>
          )}
        </p>
        {!isToday && (
          <p className="inline-flex items-center gap-2 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            <CalendarClock size={14} />
            Nothing is scheduled today — showing the most recent working day, {dayLabel}.
          </p>
        )}
      </div>

      {error && (
        <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
          {error}
        </div>
      )}

      {/* Roster */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {live.map(l => {
          const tech = l.tech
          return (
            <div
              key={tech.id}
              data-testid={`tech-card-${tech.id}`}
              // Clicking anywhere on the card opens the profile; the header
              // button below is the real control for keyboard and screen
              // readers, so the selects and links keep working normally.
              onClick={e => {
                if ((e.target as HTMLElement).closest('button, select, a, [role="dialog"]')) return
                setOpenTechId(tech.id)
              }}
              className="bg-white rounded-2xl border border-gray-100 p-5 hover:border-gray-200 hover:shadow-sm transition-all duration-200 cursor-pointer"
            >
              <div className="flex items-start justify-between gap-3 mb-4">
                <button
                  onClick={() => setOpenTechId(tech.id)}
                  aria-label={`Open ${tech.name}'s profile`}
                  className="flex items-center gap-3 text-left rounded-xl -m-1 p-1 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-brand/40 transition-colors min-w-0"
                >
                  <div
                    className="w-11 h-11 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0"
                    style={avatarStyle(tech.color)}
                  >
                    {tech.initials}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-900 inline-flex items-center gap-1">
                      {tech.name}
                      <ChevronRight size={14} className="text-gray-400" />
                    </p>
                    <div className="flex items-center gap-1 mt-0.5">
                      <Star size={11} className="text-amber-400 fill-amber-400" />
                      <span className="text-xs text-gray-500">
                        {tech.rating.toFixed(1)} · {tech.lifetimeJobs.toLocaleString()} jobs
                      </span>
                    </div>
                  </div>
                </button>
                <div className="flex-shrink-0">{techStatusBadge(l.status)}</div>
              </div>

              <div className="bg-gray-50 rounded-xl px-3.5 py-3 mb-4 min-h-[52px] flex items-center">
                {l.activeJob ? (
                  <p className="text-xs text-gray-600 leading-relaxed">
                    <span className="font-medium text-gray-900">
                      {l.status === 'en-route' ? 'On the way to: ' : 'Current: '}
                    </span>
                    {l.currentJob}
                  </p>
                ) : (
                  <p className="text-xs text-gray-500 italic">
                    {tech.offDuty ? 'Off duty — not taking calls' : 'Available — no job assigned'}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="text-center bg-gray-50 rounded-xl py-2.5">
                  <p className="text-lg font-semibold text-gray-900">{l.todayJobs}</p>
                  <p className="text-xs text-gray-500">Jobs {isToday ? 'Today' : 'That Day'}</p>
                </div>
                <div className="text-center bg-gray-50 rounded-xl py-2.5">
                  <p className="text-lg font-semibold text-gray-900">{formatCurrency(l.todayRevenue)}</p>
                  <p className="text-xs text-gray-500">Revenue Billed</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 mb-4">
                {tech.specialties.map(s => (
                  <span
                    key={s}
                    className="inline-flex items-center gap-1 text-xs font-medium text-gray-600 bg-gray-100 rounded-lg px-2 py-1"
                  >
                    <Wrench size={9} /> {s}
                  </span>
                ))}
              </div>

              <div className="mb-3">
                <AssignMenu
                  live={l}
                  queue={queue}
                  technicians={technicians}
                  onAssign={assign}
                  pending={pending}
                />
              </div>

              <div className="flex gap-2 pt-3 border-t border-gray-50">
                {tech.phone && (
                  <a
                    href={`tel:${tech.phone}`}
                    className="flex-1 flex items-center justify-center gap-2 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 px-3 py-2 rounded-xl transition-colors"
                  >
                    <Phone size={13} /> {tech.phone}
                  </a>
                )}
                <button
                  onClick={() => setOpenTechId(tech.id)}
                  className="flex-1 text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 px-3 py-2 rounded-xl transition-colors"
                >
                  View Profile
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {openTech && (
        <TechProfile
          live={openTech}
          performance={performance}
          history={history[openTech.tech.id] ?? []}
          queue={queue}
          technicians={technicians}
          dayLabel={dayLabel}
          onAssign={assign}
          pending={pending}
          onClose={() => setOpenTechId(null)}
        />
      )}
    </div>
  )
}
