'use client'

import { useEffect, useMemo, useOptimistic, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { AlertTriangle, Inbox, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { assignJob, setJobState } from '@/app/actions/dispatch'
import SortableJobCard, { JobCardBody } from '@/components/dispatch/JobCard'
import type { DispatchJob, DispatchTech, DispatchState } from '@/lib/queries/dispatch'

const QUEUE_ID = 'queue'

interface Props {
  jobs: DispatchJob[]
  technicians: DispatchTech[]
}

export default function DispatchBoard({ jobs, technicians }: Props) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [activeId, setActiveId] = useState<string | null>(null)
  const [overLane, setOverLane] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [returned, setReturned] = useState<Set<string>>(new Set())
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  const [optimisticJobs, applyMove] = useOptimistic(
    jobs,
    (state: DispatchJob[], move: { jobId: string; technicianId: string | null }) =>
      state.map(j =>
        j.id === move.jobId
          ? {
              ...j,
              technicianId: move.technicianId,
              state: (move.technicianId
                ? j.state === 'unassigned' ? 'assigned' : j.state
                : 'unassigned') as DispatchState,
            }
          : j,
      ),
  )

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  // Mouse/trackpad: 5px of travel before a drag starts, so clicking the handle
  // still works and the card doesn't jump on a twitchy trackpad.
  // Touch: a short press-and-hold instead, so a finger can still scroll the
  // board without dragging a card by accident.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const queue = optimisticJobs.filter(j => j.state === 'unassigned')

  const byTech = useMemo(() => {
    const m = new Map<string, DispatchJob[]>()
    for (const t of technicians) m.set(t.id, [])
    for (const j of optimisticJobs) {
      if (j.technicianId && m.has(j.technicianId)) m.get(j.technicianId)!.push(j)
    }
    for (const list of m.values()) list.sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))
    return m
  }, [optimisticJobs, technicians])

  /** Which lane a given job currently sits in. */
  const laneOf = (jobId: string): string => {
    const job = optimisticJobs.find(j => j.id === jobId)
    return job?.technicianId ?? QUEUE_ID
  }

  /** A drop target id is either a lane itself or a card sitting in one. */
  const resolveLane = (overId: string | null): string | null => {
    if (!overId) return null
    if (overId === QUEUE_ID || technicians.some(t => t.id === overId)) return overId
    return laneOf(overId)
  }

  const activeJob = activeId ? optimisticJobs.find(j => j.id === activeId) ?? null : null
  const conflictCount = optimisticJobs.filter(j => j.conflictsWith.length > 0).length

  const move = (jobId: string, technicianId: string | null) => {
    const job = jobs.find(j => j.id === jobId)
    if (!job || job.technicianId === technicianId) return
    setError(null)

    if (!technicianId) {
      setReturned(prev => new Set(prev).add(jobId))
      timers.current.push(
        setTimeout(
          () => setReturned(prev => {
            const next = new Set(prev)
            next.delete(jobId)
            return next
          }),
          6000,
        ),
      )
    }

    startTransition(async () => {
      applyMove({ jobId, technicianId })
      const res = await assignJob(jobId, technicianId)
      if (!res.ok) setError(res.error ?? 'Could not move that job')
      router.refresh()
    })
  }

  const advance = (jobId: string, status: 'EN_ROUTE' | 'IN_PROGRESS' | 'COMPLETED') => {
    setError(null)
    startTransition(async () => {
      const res = await setJobState(jobId, status)
      if (!res.ok) setError(res.error ?? 'Could not update that job')
      router.refresh()
    })
  }

  const onDragStart = (e: DragStartEvent) => {
    setActiveId(String(e.active.id))
    setError(null)
  }

  const onDragOver = (e: DragOverEvent) => {
    setOverLane(resolveLane(e.over ? String(e.over.id) : null))
  }

  const onDragEnd = (e: DragEndEvent) => {
    const jobId = String(e.active.id)
    const targetLane = resolveLane(e.over ? String(e.over.id) : null)
    setActiveId(null)
    setOverLane(null)
    if (!targetLane) return
    move(jobId, targetLane === QUEUE_ID ? null : targetLane)
  }

  const cardProps = (job: DispatchJob, inQueue: boolean) => ({
    job,
    inQueue,
    justReturned: returned.has(job.id),
    technicians: technicians.map(t => ({ id: t.id, name: t.name })),
    pending,
    onAssign: move,
    onAdvance: advance,
  })

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={() => { setActiveId(null); setOverLane(null) }}
    >
      <div className="space-y-4">
        {/* Status strip */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm text-gray-500">
              {queue.length} unassigned · {optimisticJobs.length} jobs today
            </span>
            {conflictCount > 0 && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 px-3 py-1.5 rounded-lg">
                <AlertTriangle size={13} /> {conflictCount} scheduling conflict{conflictCount === 1 ? '' : 's'}
              </span>
            )}
            {pending && (
              <span className="inline-flex items-center gap-1.5 text-xs text-gray-400">
                <Loader2 size={12} className="animate-spin" /> saving…
              </span>
            )}
          </div>
          <p className="text-xs text-gray-400">
            Drag a card by its handle onto a tech, or use the dropdown.
          </p>
        </div>

        {error && (
          <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">{error}</div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-4 gap-5">
          <Lane
            id={QUEUE_ID}
            isOver={overLane === QUEUE_ID}
            dragging={!!activeId}
            testId="dispatch-queue"
            header={
              <div className="flex items-center gap-2 mb-3">
                <Inbox size={15} className="text-gray-400" />
                <h3 className="font-semibold text-gray-900 text-sm">Unassigned Queue</h3>
                <span
                  className={cn(
                    'ml-auto text-xs font-semibold px-2 py-0.5 rounded-full',
                    queue.length > 0 ? 'bg-brand text-white' : 'bg-gray-100 text-gray-400',
                  )}
                >
                  {queue.length}
                </span>
              </div>
            }
            variant="queue"
            emptyText="Everything is assigned. Drag a job here to pull its tech off."
            items={queue.map(j => j.id)}
          >
            {queue.map(job => (
              <SortableJobCard key={job.id} {...cardProps(job, true)} />
            ))}
          </Lane>

          <div className="xl:col-span-3 grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
            {technicians.map(tech => {
              const list = byTech.get(tech.id) ?? []
              const active = list.filter(j => j.state !== 'completed')
              const hasConflict = list.some(j => j.conflictsWith.length > 0)

              return (
                <Lane
                  key={tech.id}
                  id={tech.id}
                  isOver={overLane === tech.id}
                  dragging={!!activeId}
                  testId={`tech-column-${tech.id}`}
                  hasConflict={hasConflict}
                  emptyText="Drop a job here"
                  items={list.map(j => j.id)}
                  header={
                    <div className="flex items-center gap-2.5 mb-3">
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                        style={{ backgroundColor: tech.color }}
                      >
                        {tech.initials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-gray-900 truncate">{tech.name}</p>
                        <p className="text-[11px] text-gray-400 capitalize">{tech.status.replace('-', ' ')}</p>
                      </div>
                      {hasConflict && <AlertTriangle size={14} className="text-red-500 flex-shrink-0" />}
                      <span className="text-[11px] text-gray-400 flex-shrink-0">{active.length} active</span>
                    </div>
                  }
                >
                  {list.map(job => (
                    <SortableJobCard key={job.id} {...cardProps(job, false)} />
                  ))}
                </Lane>
              )
            })}
          </div>
        </div>
      </div>

      {/* The card that follows the cursor — smooth, lifted, no native ghost. */}
      <DragOverlay dropAnimation={{ duration: 220, easing: 'cubic-bezier(0.18, 0.67, 0.6, 1.22)' }}>
        {activeJob ? (
          <div className="w-[280px] cursor-grabbing">
            <JobCardBody {...cardProps(activeJob, activeJob.state === 'unassigned')} dragging />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}

/** A droppable column. Highlights whenever a card would land here. */
function Lane({
  id,
  items,
  isOver,
  dragging,
  header,
  children,
  emptyText,
  testId,
  variant = 'tech',
  hasConflict = false,
}: {
  id: string
  items: string[]
  isOver: boolean
  dragging: boolean
  header: React.ReactNode
  children: React.ReactNode
  emptyText: string
  testId: string
  variant?: 'queue' | 'tech'
  hasConflict?: boolean
}) {
  const { setNodeRef } = useDroppable({ id })

  return (
    <div
      ref={setNodeRef}
      data-testid={testId}
      className={cn(
        'rounded-2xl p-4 transition-all duration-150 self-start',
        variant === 'queue' ? 'border-2 border-dashed bg-white' : 'border bg-white',
        isOver
          ? 'border-brand ring-2 ring-brand/25 bg-brand-50/50 scale-[1.01]'
          : dragging
            ? 'border-gray-300'
            : hasConflict
              ? 'border-red-200'
              : variant === 'queue' ? 'border-gray-200' : 'border-gray-100',
      )}
    >
      {header}
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        <div className="space-y-2.5 min-h-[64px]">
          {items.length === 0 && (
            <p
              className={cn(
                'text-[11px] text-center py-5 rounded-xl border border-dashed transition-colors',
                isOver ? 'text-brand border-brand bg-brand-50/60' : 'text-gray-300 border-gray-150',
              )}
            >
              {emptyText}
            </p>
          )}
          {children}
        </div>
      </SortableContext>
    </div>
  )
}
