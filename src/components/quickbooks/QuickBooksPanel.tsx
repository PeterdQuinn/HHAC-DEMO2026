'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2, Loader2, RefreshCw, Link2, Database, Users, FileText, BookOpen } from 'lucide-react'
import { connectQuickBooks, syncQuickBooksNow } from '@/app/actions/quickbooks'
import { relativeTime } from '@/lib/format'

type Stage = 'idle' | 'connecting' | 'importing' | 'done'

const STAGE_COPY: Record<Exclude<Stage, 'idle'>, string> = {
  connecting: 'Connecting…',
  importing: 'Connecting… / Importing…',
  done: 'QuickBooks Connected',
}

/**
 * DEMO ACTION — the connect sequence is staged on the client for effect, but
 * each stage lands on a real database write (see src/app/actions/quickbooks.ts).
 * No Intuit OAuth is involved.
 */
export function ConnectQuickBooksButton({ className }: { className?: string }) {
  const router = useRouter()
  const [stage, setStage] = useState<Stage>('idle')
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const start = () => {
    if (stage !== 'idle') return
    setStage('connecting')
    timers.current.push(
      setTimeout(() => setStage('importing'), 1100),
      setTimeout(async () => {
        await connectQuickBooks()
        setStage('done')
        router.refresh()
      }, 2600),
    )
  }

  const busy = stage === 'connecting' || stage === 'importing'

  return (
    <button
      onClick={start}
      disabled={stage !== 'idle'}
      className={
        className ??
        'inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#2CA01C] hover:bg-[#248016] disabled:opacity-90 px-5 py-2.5 rounded-xl transition-colors'
      }
    >
      {busy ? <Loader2 size={15} className="animate-spin" /> : stage === 'done' ? <CheckCircle2 size={15} /> : <Link2 size={15} />}
      {stage === 'idle' ? 'Connect QuickBooks' : STAGE_COPY[stage]}
    </button>
  )
}

interface GateProps {
  title: string
  description: string
  /** What the import will bring in — shown as a preview of the payload. */
  preview: { customers: number; invoices: number; pricebookItems: number }
}

/** Shown on Customers / Invoices / Pricebook until QuickBooks is connected. */
export function QuickBooksGate({ title, description, preview }: GateProps) {
  const items = [
    { icon: Users, label: 'Customers', value: preview.customers },
    { icon: FileText, label: 'Invoices', value: preview.invoices },
    { icon: BookOpen, label: 'Pricebook items', value: preview.pricebookItems },
  ]

  return (
    <div className="bg-white rounded-2xl border border-gray-100 px-6 py-12 text-center animate-fade-in">
      <div className="w-14 h-14 rounded-2xl bg-[#2CA01C]/10 flex items-center justify-center mx-auto mb-5">
        <Database size={24} className="text-[#2CA01C]" />
      </div>
      <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
      <p className="text-sm text-gray-500 mt-2 max-w-md mx-auto leading-relaxed">{description}</p>

      <div className="flex items-center justify-center gap-3 mt-7 flex-wrap">
        {items.map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex items-center gap-2.5 bg-gray-50 border border-gray-100 rounded-xl px-4 py-2.5">
            <Icon size={15} className="text-gray-400" />
            <div className="text-left">
              <p className="text-sm font-semibold text-gray-900 leading-none">{value.toLocaleString()}</p>
              <p className="text-[11px] text-gray-400 mt-0.5">{label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-7">
        <ConnectQuickBooksButton />
      </div>
      <p className="text-[11px] text-gray-400 mt-3">
        Demo action — imports from this app&apos;s own database. No Intuit OAuth.
      </p>
    </div>
  )
}

interface BannerProps {
  lastSyncedAt: string | null
  syncedInvoices: number
  totalInvoices: number
  accountName: string | null
}

/** Connected-state banner with a live-looking "last synced" line. */
export function QuickBooksBanner({ lastSyncedAt, syncedInvoices, totalInvoices, accountName }: BannerProps) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  // Re-render every 30s so the relative timestamp keeps moving during a demo.
  const [, setTick] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 30000)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-5 py-3.5 flex items-center justify-between gap-3 flex-wrap">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse flex-shrink-0" />
        <p className="text-sm font-medium text-emerald-800">QuickBooks Connected</p>
        <p className="text-xs text-emerald-600 hidden sm:block truncate">
          Last synced {relativeTime(lastSyncedAt)} · {syncedInvoices} of {totalInvoices} invoices synced
          {accountName ? ` · ${accountName}` : ''}
        </p>
      </div>
      <button
        onClick={() =>
          startTransition(async () => {
            await syncQuickBooksNow()
            router.refresh()
          })
        }
        disabled={pending}
        className="flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-white border border-emerald-200 px-3 py-1.5 rounded-lg hover:bg-emerald-50 transition-colors disabled:opacity-60"
      >
        <RefreshCw size={12} className={pending ? 'animate-spin' : undefined} />
        {pending ? 'Syncing…' : 'Sync Now'}
      </button>
    </div>
  )
}
