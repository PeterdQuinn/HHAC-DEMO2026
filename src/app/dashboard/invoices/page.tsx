import { AlertTriangle, Clock, TrendingUp, Wallet } from 'lucide-react'
import InvoicesTable from '@/components/invoices/InvoicesTable'
import NewInvoiceButton from '@/components/forms/NewInvoiceButton'
import { QuickBooksGate, QuickBooksBanner } from '@/components/quickbooks/QuickBooksPanel'
import { formatCurrency, formatCurrencyFull } from '@/lib/utils'
import { getInvoices, getInvoiceSummary, getInvoiceableJobs } from '@/lib/queries/invoices'
import { getQuickBooksState, getQuickBooksCounts } from '@/lib/queries/integrations'
import { getCustomers } from '@/lib/queries/people'

/** Today, and the usual net-15 due date, as YYYY-MM-DD for the date inputs. */
function isoDay(offsetDays = 0): string {
  const now = new Date()
  const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  return new Date(day.getTime() + offsetDays * 86400000).toISOString().slice(0, 10)
}

const BUCKET_STYLES = [
  { bar: 'bg-emerald-500', text: 'text-emerald-700', border: 'border-emerald-200', bg: 'bg-emerald-50' },
  { bar: 'bg-amber-500', text: 'text-amber-700', border: 'border-amber-200', bg: 'bg-amber-50' },
  { bar: 'bg-red-500', text: 'text-red-700', border: 'border-red-200', bg: 'bg-red-50' },
]

export default async function InvoicesPage() {
  const [qb, counts] = await Promise.all([getQuickBooksState(), getQuickBooksCounts()])

  if (!qb.connected) {
    return (
      <QuickBooksGate
        title="Connect QuickBooks to load your invoices"
        description="Once connected, every invoice flows in with its status and sync state — outstanding totals, aging buckets and overdue flags update automatically."
        preview={counts}
      />
    )
  }

  const [invoices, summary, customers, invoiceableJobs] = await Promise.all([
    getInvoices(),
    getInvoiceSummary(),
    getCustomers(),
    getInvoiceableJobs(),
  ])

  return (
    <div className="space-y-5 animate-fade-in">
      <QuickBooksBanner
        lastSyncedAt={qb.lastSyncedAt?.toISOString() ?? null}
        syncedInvoices={counts.syncedInvoices}
        totalInvoices={counts.invoices}
        accountName={qb.accountName}
      />

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Money coming in</h2>
          <p className="text-sm text-gray-600 mt-0.5">Everything billed, what's still owed, and how old it is.</p>
        </div>
        <NewInvoiceButton
          customers={customers.map(c => ({ id: c.id, name: c.name }))}
          jobs={invoiceableJobs}
          defaultIssuedAt={isoDay()}
          defaultDueAt={isoDay(15)}
        />
      </div>

      {/* Command center headline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-gray-900 rounded-2xl p-6 text-white lg:col-span-1">
          <div className="flex items-center gap-2 text-gray-200 text-xs font-semibold uppercase tracking-wide">
            <Wallet size={16} /> Money Owed to You
          </div>
          <p className="text-4xl font-semibold mt-3 leading-none">
            {formatCurrency(summary.totalOutstanding)}
          </p>
          <p className="text-sm text-gray-200 mt-2">
            from {summary.outstandingCount} unpaid invoice{summary.outstandingCount === 1 ? '' : 's'}
          </p>
          <div className="mt-5 pt-4 border-t border-white/10 grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide">Avg age</p>
              <p className="text-lg font-semibold mt-0.5">{summary.avgDaysOutstanding} days</p>
            </div>
            <div>
              <p className="text-xs text-gray-200 uppercase tracking-wide">Collected</p>
              <p className="text-lg font-semibold mt-0.5">{formatCurrency(summary.totalCollected)}</p>
            </div>
          </div>
        </div>

        {/* Aging buckets */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">How Long You&apos;ve Been Waiting</h3>
              <p className="text-sm text-gray-600 mt-0.5">Unpaid invoices, grouped by how long they&apos;ve been outstanding</p>
            </div>
            {summary.overdueCount > 0 && (
              <div className="flex items-center gap-1.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 px-3 py-1.5 rounded-lg">
                <AlertTriangle size={13} />
                {summary.overdueCount} past due · {formatCurrency(summary.totalOverdue)}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {summary.buckets.map((b, i) => {
              const style = BUCKET_STYLES[i]
              return (
                <div key={b.key} className={`rounded-xl border ${style.border} ${style.bg} p-4`}>
                  <div className="flex items-center gap-1.5">
                    <Clock size={12} className={style.text} />
                    <p className={`text-xs font-semibold ${style.text}`}>{b.label}</p>
                  </div>
                  <p className="text-2xl font-semibold text-gray-900 mt-2 leading-none">
                    {formatCurrency(b.amount)}
                  </p>
                  <p className="text-xs text-gray-500 mt-1.5">
                    {b.count} invoice{b.count === 1 ? '' : 's'} · {b.percent.toFixed(0)}% of open
                  </p>
                  <div className="mt-3 h-1.5 bg-white/70 rounded-full overflow-hidden">
                    <div className={`h-full ${style.bar} rounded-full`} style={{ width: `${b.percent}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Secondary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Collected', value: formatCurrencyFull(summary.totalCollected), sub: `${summary.collectedCount} invoices`, icon: TrendingUp },
          { label: 'Outstanding', value: formatCurrencyFull(summary.totalOutstanding), sub: `${summary.outstandingCount} invoices`, icon: Wallet },
          { label: 'Overdue', value: formatCurrencyFull(summary.totalOverdue), sub: `${summary.overdueCount} invoices`, icon: AlertTriangle, alert: true },
          { label: 'Not Yet in QuickBooks', value: `${summary.qbPendingCount}`, sub: `${summary.draftCount} still drafts`, icon: Clock },
        ].map(s => (
          <div
            key={s.label}
            className={`bg-white rounded-2xl border p-4 ${s.alert && summary.totalOverdue > 0 ? 'border-red-100' : 'border-gray-100'}`}
          >
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{s.label}</p>
            <p
              className={`text-xl font-semibold mt-1 ${
                s.alert && summary.totalOverdue > 0 ? 'text-red-600' : 'text-gray-900'
              }`}
            >
              {s.value}
            </p>
            <p className="text-xs text-gray-500 mt-0.5">{s.sub}</p>
          </div>
        ))}
      </div>

      <InvoicesTable invoices={invoices} />
    </div>
  )
}
