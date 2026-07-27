'use client'

import { UserPlus, Repeat } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import type { DispatchJob } from '@/lib/queries/dispatch'
import type { TechnicianRow } from '@/lib/queries/people'
import type { AssignHandlers, TechLive } from '@/components/technicians/types'

const SELECT_CLASS =
  'w-full text-sm border border-gray-300 rounded-xl px-3 py-2.5 bg-white text-gray-800 font-medium outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:opacity-50'

function jobOptionLabel(job: DispatchJob): string {
  const money = job.amount > 0 ? ` · ${formatCurrency(job.amount)}` : ''
  return `${job.number} — ${job.customer} · ${job.serviceType}${money}`
}

/**
 * Assign and reassign, straight from a technician. Both selects call the same
 * assignJob server action the dispatch board uses, so a move made here is the
 * same write and shows up on the board immediately.
 */
export default function AssignMenu({
  live,
  queue,
  technicians,
  onAssign,
  pending,
}: AssignHandlers & {
  live: TechLive
  /** Jobs currently waiting for a technician. */
  queue: DispatchJob[]
  technicians: TechnicianRow[]
}) {
  const active = live.activeJob
  const activeJob = active ? live.jobs.find(j => j.id === active.id) ?? null : null
  const others = technicians.filter(t => t.id !== live.tech.id)

  return (
    <div className="space-y-2">
      <label className="block">
        <span className="sr-only">Assign a waiting job to {live.tech.name}</span>
        <div className="relative">
          <UserPlus
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
          />
          <select
            value=""
            disabled={pending || queue.length === 0}
            onChange={e => e.target.value && onAssign(e.target.value, live.tech.id)}
            aria-label={`Assign a waiting job to ${live.tech.name}`}
            className={`${SELECT_CLASS} pl-9`}
          >
            <option value="">
              {queue.length === 0
                ? 'No jobs waiting for a tech'
                : `Assign a waiting job (${queue.length})…`}
            </option>
            {queue.map(j => (
              <option key={j.id} value={j.id}>
                {jobOptionLabel(j)}
              </option>
            ))}
          </select>
        </div>
      </label>

      {activeJob && (
        <label className="block">
          <span className="sr-only">Move {activeJob.number} to another technician</span>
          <div className="relative">
            <Repeat
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
            />
            <select
              value=""
              disabled={pending}
              onChange={e => {
                if (!e.target.value) return
                onAssign(activeJob.id, e.target.value === 'queue' ? null : e.target.value)
              }}
              aria-label={`Move ${activeJob.number} to another technician`}
              className={`${SELECT_CLASS} pl-9`}
            >
              <option value="">Move {activeJob.number} to…</option>
              {others.map(t => (
                <option key={t.id} value={t.id}>
                  {t.name}
                  {t.offDuty ? ' (off duty)' : ''}
                </option>
              ))}
              <option value="queue">Back to the queue</option>
            </select>
          </div>
        </label>
      )}
    </div>
  )
}
