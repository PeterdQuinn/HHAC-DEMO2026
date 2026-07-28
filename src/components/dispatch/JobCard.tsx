'use client'

import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { AlertTriangle, GripVertical, Flame, Undo2, MapPin, Clock, ArrowRight } from 'lucide-react'
import { cn, formatCurrency } from '@/lib/utils'
import { jobStatusBadge } from '@/components/ui/Badge'
import type { DispatchJob, DispatchState } from '@/lib/queries/dispatch'

export const NEXT_STATE: Partial<
  Record<DispatchState, { label: string; status: 'EN_ROUTE' | 'IN_PROGRESS' | 'COMPLETED' }>
> = {
  assigned: { label: 'On the way', status: 'EN_ROUTE' },
  'en-route': { label: 'Arrived', status: 'IN_PROGRESS' },
  'on-site': { label: 'Finished', status: 'COMPLETED' },
}

interface Props {
  job: DispatchJob
  inQueue: boolean
  justReturned: boolean
  technicians: { id: string; name: string }[]
  pending: boolean
  onAssign: (jobId: string, technicianId: string | null) => void
  onAdvance: (jobId: string, status: 'EN_ROUTE' | 'IN_PROGRESS' | 'COMPLETED') => void
  /** Rendered inside DragOverlay — no sortable wiring, just the visual. */
  overlay?: boolean
}

/** The visual card. Shared by the lane and the drag overlay so they can't drift. */
export function JobCardBody({
  job,
  inQueue,
  justReturned,
  technicians,
  pending,
  onAssign,
  onAdvance,
  dragging,
  listeners,
  attributes,
  setActivatorNodeRef,
}: Props & {
  dragging?: boolean
  listeners?: Record<string, unknown>
  attributes?: Record<string, unknown>
  setActivatorNodeRef?: (el: HTMLElement | null) => void
}) {
  const conflicted = job.conflictsWith.length > 0
  const next = NEXT_STATE[job.state]
  const draggable = job.state !== 'completed'

  return (
    <div
      data-testid={`job-card-${job.number}`}
      className={cn(
        'group rounded-xl border bg-white p-3.5 transition-shadow',
        dragging && 'shadow-xl ring-2 ring-brand/30 rotate-[1.5deg] cursor-grabbing',
        conflicted ? 'border-red-300 bg-red-50/50'
          : justReturned ? 'border-brand ring-2 ring-brand/20 bg-brand-50/50'
          : job.isEmergency && inQueue ? 'border-red-300 bg-red-50/40'
          : 'border-gray-150 hover:border-gray-300',
      )}
      style={{ borderColor: conflicted || justReturned || (job.isEmergency && inQueue) ? undefined : '#E9E8E4' }}
    >
      <div className="flex items-start gap-2">
        {draggable && (
          <button
            ref={setActivatorNodeRef}
            {...(listeners ?? {})}
            {...(attributes ?? {})}
            aria-label={`Drag ${job.number} to reassign`}
            title="Drag to move this job to another technician"
            // touch-action:none lets a finger drag the card instead of scrolling.
            style={{ touchAction: 'none' }}
            className="flex items-center justify-center min-w-[44px] min-h-[44px] -ml-1 -mt-1 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100 active:bg-gray-200 flex-shrink-0 cursor-grab active:cursor-grabbing focus:outline-none focus:ring-2 focus:ring-brand/50 transition-colors"
          >
            <GripVertical size={20} />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            {job.isEmergency && <Flame size={14} className="text-red-600 flex-shrink-0" />}
            <span className="text-xs font-mono text-gray-500">{job.number}</span>
            <span className="text-sm font-medium text-gray-900 truncate">{job.customer}</span>
          </div>
          <p className="text-xs text-gray-500 mt-0.5">{job.serviceType}</p>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <span className="inline-flex items-center gap-1 text-xs text-gray-500">
              <Clock size={13} /> {job.timeLabel}
            </span>
            {job.address && (
              <span className="inline-flex items-center gap-1 text-xs text-gray-500 truncate max-w-[180px]">
                <MapPin size={13} /> {job.address.split(',')[0]}
              </span>
            )}
            {job.amount > 0 && (
              <span className="text-xs font-medium text-gray-600">{formatCurrency(job.amount)}</span>
            )}
          </div>
        </div>
        <div className="flex-shrink-0">{jobStatusBadge(job.state === 'unassigned' ? 'pending' : job.state)}</div>
      </div>

      {conflicted && (
        <div className="mt-2 flex items-start gap-1.5 text-xs text-red-700 bg-red-100 border border-red-200 rounded-lg px-2 py-1.5">
          <AlertTriangle size={14} className="mt-0.5 flex-shrink-0" />
          <span>Same time as {job.conflictsWith.join(', ')} — this tech can't be in two places at once.</span>
        </div>
      )}

      {justReturned && (
        <p className="mt-2 text-xs font-medium text-brand-600">Back in the queue — needs a technician.</p>
      )}

      {job.lastAssignedFrom && !justReturned && (
        <p className="mt-2 text-xs text-gray-500 flex items-center gap-1">
          <Undo2 size={13} /> Reassigned from {job.lastAssignedFrom}
          {/* Already formatted in the company's timezone by the board query. */}
          {job.lastAssignedAtLabel && ` at ${job.lastAssignedAtLabel}`}
        </p>
      )}

      {draggable && !dragging && (
        <div className="mt-2.5 pt-2.5 border-t border-gray-100 flex items-center gap-2 flex-wrap">
          <select
            value={job.technicianId ?? ''}
            onChange={e => onAssign(job.id, e.target.value || null)}
            disabled={pending}
            aria-label={`Assigned tech for ${job.number}`}
            className="text-sm border border-gray-300 rounded-lg px-2.5 py-2 bg-white text-gray-800 font-medium outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:opacity-50 max-w-[170px]"
          >
            <option value="">Not assigned yet</option>
            {technicians.map(t => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>

          {next && job.technicianId && (
            <button
              onClick={() => onAdvance(job.id, next.status)}
              disabled={pending}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-white hover:bg-brand-600 border border-brand-200 bg-brand-50 rounded-lg px-3 py-2 transition-colors disabled:opacity-50"
            >
              {next.label} <ArrowRight size={14} />
            </button>
          )}
        </div>
      )}
    </div>
  )
}

/** Sortable wrapper — the card as it sits in a lane. */
export default function SortableJobCard(props: Props) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: props.job.id, disabled: props.job.state === 'completed' })

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        // The original stays in place as a faint placeholder; the DragOverlay
        // is what follows the cursor.
        opacity: isDragging ? 0.35 : 1,
      }}
    >
      <JobCardBody
        {...props}
        listeners={listeners as Record<string, unknown>}
        attributes={attributes as unknown as Record<string, unknown>}
        setActivatorNodeRef={setActivatorNodeRef}
      />
    </div>
  )
}
