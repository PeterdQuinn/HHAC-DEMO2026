'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { PhoneMissed, MessageSquare, UserPlus, Play, Loader2, Check, ArrowRight } from 'lucide-react'
import { receiveMissedCall, convertMissedCallToLead, type MissedCallEvent } from '@/app/actions/twilio'
import { cn } from '@/lib/utils'

type Step = 'idle' | 'ringing' | 'texting' | 'converting' | 'done' | 'empty'

interface Props {
  queued: number
  converted: number
  recent: { id: string; callerName: string; callerPhone: string; reason: string | null; at: string }[]
}

const STEPS = [
  { key: 'ringing', icon: PhoneMissed, label: 'Missed call received' },
  { key: 'texting', icon: MessageSquare, label: 'Auto-text sent' },
  { key: 'converting', icon: UserPlus, label: 'Lead added to dashboard' },
] as const

const ORDER: Step[] = ['idle', 'ringing', 'texting', 'converting', 'done']

export default function MissedCallTile({ queued, converted, recent }: Props) {
  const router = useRouter()
  const [step, setStep] = useState<Step>('idle')
  const [call, setCall] = useState<MissedCallEvent | null>(null)
  const [leadName, setLeadName] = useState<string | null>(null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const wait = (ms: number) => new Promise(resolve => timers.current.push(setTimeout(resolve, ms)))

  const play = async () => {
    if (step !== 'idle' && step !== 'done' && step !== 'empty') return

    setStep('ringing')
    setCall(null)
    setLeadName(null)

    await wait(900)
    const event = await receiveMissedCall()
    if (!event) {
      setStep('empty')
      return
    }
    setCall(event)

    await wait(1100)
    setStep('texting')

    await wait(1500)
    setStep('converting')

    const lead = await convertMissedCallToLead(event.id)
    await wait(900)
    setLeadName(lead?.name ?? event.callerName)
    setStep('done')
    router.refresh()
  }

  const stepIndex = ORDER.indexOf(step)
  const running = step === 'ringing' || step === 'texting' || step === 'converting'

  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden flex flex-col">
      <div className="px-5 py-4 border-b border-gray-50 flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-semibold text-gray-900">Missed Calls</h3>
            <span className="inline-flex items-center text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-full">
              Demo action only
            </span>
          </div>
          <p className="text-xs text-gray-400 mt-1">
            {queued} in queue · {converted} converted to leads
          </p>
        </div>
        <div className="w-9 h-9 rounded-xl bg-red-50 flex items-center justify-center flex-shrink-0">
          <PhoneMissed size={17} className="text-red-500" />
        </div>
      </div>

      <div className="px-5 py-4 flex-1">
        {/* Flow steps */}
        <div className="space-y-2.5">
          {STEPS.map((s, i) => {
            const myIndex = i + 1
            const active = stepIndex === myIndex
            const complete = stepIndex > myIndex || step === 'done'
            const Icon = s.icon
            return (
              <div
                key={s.key}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-3.5 py-2.5 border transition-all duration-300',
                  complete ? 'bg-emerald-50 border-emerald-200'
                    : active ? 'bg-brand-50 border-brand-200'
                    : 'bg-gray-50 border-gray-100',
                )}
              >
                <div
                  className={cn(
                    'w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors',
                    complete ? 'bg-emerald-500 text-white'
                      : active ? 'bg-brand text-white'
                      : 'bg-white text-gray-300 border border-gray-200',
                  )}
                >
                  {complete ? <Check size={14} /> : active ? <Loader2 size={13} className="animate-spin" /> : <Icon size={13} />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className={cn('text-xs font-medium', complete || active ? 'text-gray-900' : 'text-gray-400')}>
                    {s.label}
                  </p>
                  {s.key === 'ringing' && call && (stepIndex >= 1) && (
                    <p className="text-[11px] text-gray-500 truncate mt-0.5">
                      {call.callerName} · {call.callerPhone}
                    </p>
                  )}
                  {s.key === 'texting' && call && stepIndex >= 2 && (
                    <p className="text-[11px] text-gray-500 line-clamp-2 mt-0.5 leading-snug">
                      “{call.autoTextBody}”
                    </p>
                  )}
                  {s.key === 'converting' && leadName && (
                    <p className="text-[11px] text-emerald-700 font-medium truncate mt-0.5">
                      {leadName} added to Customers
                    </p>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {step === 'empty' && (
          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-3">
            No calls left in the queue. Use “Reset demo state” in the sidebar to refill it.
          </p>
        )}

        {step === 'done' && (
          <Link
            href="/dashboard/customers"
            className="flex items-center justify-center gap-1.5 text-xs font-semibold text-brand hover:underline mt-3"
          >
            See the new lead in Customers <ArrowRight size={12} />
          </Link>
        )}

        {/* Previously converted */}
        {recent.length > 0 && step === 'idle' && (
          <div className="mt-4 pt-3 border-t border-gray-50">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-2">
              Recently converted
            </p>
            <div className="space-y-1.5">
              {recent.slice(0, 3).map(r => (
                <div key={r.id} className="flex items-center justify-between gap-2">
                  <span className="text-xs text-gray-600 truncate">{r.callerName}</span>
                  <span className="text-[11px] text-gray-400 flex-shrink-0">{r.callerPhone}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="px-5 pb-5">
        <button
          onClick={play}
          disabled={running}
          className="w-full flex items-center justify-center gap-2 text-sm font-semibold text-white bg-brand hover:bg-brand-600 disabled:opacity-70 px-4 py-2.5 rounded-xl transition-colors"
        >
          {running ? <Loader2 size={15} className="animate-spin" /> : <Play size={14} />}
          {running ? 'Playing…' : step === 'done' ? 'Play again' : 'Play missed-call flow'}
        </button>
        <p className="text-[10px] text-gray-400 text-center mt-2">
          Simulated walkthrough — no Twilio account or SMS involved.
        </p>
      </div>
    </div>
  )
}
