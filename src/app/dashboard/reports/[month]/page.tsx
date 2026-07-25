import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  ArrowLeft, Briefcase, FileText, Wallet, AlertCircle, UserPlus,
  TrendingDown, CheckCircle2, XCircle, Clock,
} from 'lucide-react'
import MonthJobsTable from '@/components/reports/MonthJobsTable'
import DownloadReportButton from '@/components/reports/DownloadReportButton'
import { invoiceStatusBadge, qbStatusBadge } from '@/components/ui/Badge'
import { formatCurrency, formatCurrencyFull } from '@/lib/utils'
import { formatDateShort, isValidMonthKey } from '@/lib/format'
import { getMonthReport } from '@/lib/queries/reports'
import { getCompany } from '@/lib/tenant'

export default async function MonthReportPage({ params }: { params: { month: string } }) {
  if (!isValidMonthKey(params.month)) notFound()

  const [report, company] = await Promise.all([getMonthReport(params.month), getCompany()])
  if (!report) notFound()

  const { stats, quoteSummary, invoiceTotals } = report
  const netCash = stats.amountCollected - report.purchasesTotal

  const quickStats = [
    { label: 'Jobs completed', value: stats.jobsCompleted.toLocaleString(), icon: Briefcase },
    { label: 'Invoices issued', value: stats.invoicesIssued.toLocaleString(), icon: FileText },
    { label: 'Amount collected', value: formatCurrency(stats.amountCollected), icon: Wallet },
    { label: 'Still outstanding', value: formatCurrency(stats.amountOutstanding), icon: AlertCircle, alert: stats.amountOutstanding > 0 },
    { label: 'New customers', value: stats.newCustomers.toLocaleString(), icon: UserPlus },
  ]

  return (
    <div className="space-y-6 animate-fade-in print:space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-3 flex-wrap print:hidden">
        <Link
          href="/dashboard/reports"
          className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft size={15} /> All reports
        </Link>
        <DownloadReportButton />
      </div>

      {/* Header */}
      <div className="bg-gray-900 rounded-2xl px-7 py-7 text-white print:break-inside-avoid">
        <div className="flex items-start justify-between gap-6 flex-wrap">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-brand">
              {company.name} · Monthly Report
            </p>
            <h1 className="text-3xl font-semibold mt-1.5">{report.label}</h1>
            <p className="text-sm text-gray-400 mt-1">
              Generated from {stats.jobsCompleted} completed jobs and {stats.invoicesIssued} invoices
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400">
              Total Revenue
            </p>
            <p className="text-5xl font-semibold leading-none mt-1.5">
              {formatCurrency(report.totalRevenue)}
            </p>
          </div>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mt-7 pt-6 border-t border-white/10">
          {quickStats.map(s => (
            <div key={s.label}>
              <div className="flex items-center gap-1.5 text-gray-400">
                <s.icon size={12} />
                <p className="text-[11px] uppercase tracking-wide">{s.label}</p>
              </div>
              <p className={`text-xl font-semibold mt-1 ${s.alert ? 'text-amber-300' : 'text-white'}`}>
                {s.value}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Revenue breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 print:break-inside-avoid">
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <h3 className="font-semibold text-gray-900">Revenue by Service Type</h3>
          <p className="text-xs text-gray-400 mt-0.5 mb-5">Share of {formatCurrency(report.totalRevenue)}</p>
          <div className="space-y-4">
            {report.byCategory.map(c => (
              <div key={c.category}>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                    <span className="text-sm font-medium text-gray-700">{c.name}</span>
                    <span className="text-xs text-gray-400">{c.jobs} jobs</span>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-semibold text-gray-900">{formatCurrency(c.amount)}</span>
                    <span className="text-xs text-gray-400 ml-2 tabular-nums">{c.percent.toFixed(1)}%</span>
                  </div>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${c.percent}%`, backgroundColor: c.color }} />
                </div>
              </div>
            ))}
            {report.byCategory.length === 0 && (
              <p className="text-sm text-gray-400">No completed work this month.</p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <h3 className="font-semibold text-gray-900">Revenue by Technician</h3>
          <p className="text-xs text-gray-400 mt-0.5 mb-5">Who brought in what</p>
          <div className="space-y-3.5">
            {report.byTechnician.map(t => (
              <div key={t.id} className="flex items-center gap-3">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                  style={{ backgroundColor: t.color }}
                >
                  {t.initials}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-gray-900 truncate">{t.name}</p>
                    <p className="text-sm font-semibold text-gray-900 whitespace-nowrap">
                      {formatCurrency(t.amount)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="h-1.5 bg-gray-100 rounded-full flex-1 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${t.percent}%`, backgroundColor: t.color }}
                      />
                    </div>
                    <span className="text-[11px] text-gray-400 w-16 text-right">
                      {t.jobs} jobs · {t.percent.toFixed(0)}%
                    </span>
                  </div>
                </div>
              </div>
            ))}
            {report.byTechnician.length === 0 && (
              <p className="text-sm text-gray-400">No technician revenue recorded.</p>
            )}
          </div>
        </div>
      </div>

      {/* Jobs table */}
      <MonthJobsTable jobs={report.jobs} />

      {/* Invoices */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden print:break-inside-auto">
        <div className="px-5 py-4 border-b border-gray-50">
          <h3 className="font-semibold text-gray-900">Invoices Issued</h3>
          <p className="text-xs text-gray-400 mt-0.5">{report.invoices.length} invoices this month</p>
        </div>
        <div className="overflow-x-auto max-h-[480px] overflow-y-auto print:max-h-none print:overflow-visible">
          <table className="w-full min-w-[760px]">
            <thead className="sticky top-0 bg-white z-10">
              <tr className="border-b border-gray-100">
                {['Invoice', 'Customer', 'Issued', 'Due', 'QB Sync', 'Amount', 'Status'].map(h => (
                  <th
                    key={h}
                    className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider first:pl-5 last:pr-5"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {report.invoices.map(inv => (
                <tr key={inv.id} className={`hover:bg-gray-50/70 transition-colors ${inv.overdue ? 'bg-red-50/40' : ''}`}>
                  <td className="pl-5 pr-4 py-3 text-xs font-mono text-gray-400">{inv.number}</td>
                  <td className="px-4 py-3 text-sm font-medium text-gray-900">{inv.customer}</td>
                  <td className="px-4 py-3 text-xs text-gray-500">{formatDateShort(inv.issuedAt)}</td>
                  <td className={`px-4 py-3 text-xs font-medium ${inv.overdue ? 'text-red-600' : 'text-gray-500'}`}>
                    {formatDateShort(inv.dueAt)}
                  </td>
                  <td className="px-4 py-3">{qbStatusBadge(inv.qbStatus)}</td>
                  <td className="px-4 py-3 text-sm font-semibold text-gray-900">
                    {formatCurrencyFull(inv.amount)}
                  </td>
                  <td className="px-5 py-3">
                    {inv.overdue ? invoiceStatusBadge('overdue') : invoiceStatusBadge(inv.status)}
                  </td>
                </tr>
              ))}
              {report.invoices.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-gray-400">
                    No invoices issued this month
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot className="border-t-2 border-gray-100 bg-gray-50">
              <tr className="text-sm">
                <td colSpan={4} className="pl-5 pr-4 py-3 font-semibold text-gray-900">
                  Totals
                </td>
                <td className="px-4 py-3 text-xs text-gray-500">
                  Paid {formatCurrency(invoiceTotals.paid)}
                </td>
                <td className="px-4 py-3 font-semibold text-gray-900">
                  {formatCurrencyFull(invoiceTotals.invoiced)}
                </td>
                <td className="px-5 py-3 text-xs">
                  <span className="text-amber-700">Open {formatCurrency(invoiceTotals.outstanding)}</span>
                  {invoiceTotals.overdue > 0 && (
                    <span className="text-red-600 block mt-0.5">
                      Overdue {formatCurrency(invoiceTotals.overdue)}
                    </span>
                  )}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Payments & purchases */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 print:break-inside-avoid">
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-50 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-gray-900">Payments Received</h3>
              <p className="text-xs text-gray-400 mt-0.5">{report.payments.length} payments — money in</p>
            </div>
            <p className="text-lg font-semibold text-emerald-600">
              +{formatCurrency(report.paymentsTotal)}
            </p>
          </div>
          <div className="max-h-[340px] overflow-y-auto print:max-h-none">
            <table className="w-full">
              <tbody className="divide-y divide-gray-50">
                {report.payments.map(p => (
                  <tr key={p.id} className="hover:bg-gray-50/70">
                    <td className="pl-5 pr-3 py-2.5 text-xs text-gray-500 whitespace-nowrap">
                      {formatDateShort(p.date)}
                    </td>
                    <td className="px-3 py-2.5 text-sm text-gray-900">{p.customer}</td>
                    <td className="px-3 py-2.5 text-xs text-gray-400">{p.method}</td>
                    <td className="px-5 py-2.5 text-sm font-semibold text-gray-900 text-right whitespace-nowrap">
                      {formatCurrencyFull(p.amount)}
                    </td>
                  </tr>
                ))}
                {report.payments.length === 0 && (
                  <tr>
                    <td className="px-5 py-8 text-center text-sm text-gray-400">No payments this month</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-50 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-gray-900">Parts &amp; Equipment</h3>
              <p className="text-xs text-gray-400 mt-0.5">{report.purchases.length} purchases — money out</p>
            </div>
            <p className="text-lg font-semibold text-red-500">
              −{formatCurrency(report.purchasesTotal)}
            </p>
          </div>
          <div className="max-h-[340px] overflow-y-auto print:max-h-none">
            <table className="w-full">
              <tbody className="divide-y divide-gray-50">
                {report.purchases.map(p => (
                  <tr key={p.id} className="hover:bg-gray-50/70">
                    <td className="pl-5 pr-3 py-2.5 text-xs text-gray-500 whitespace-nowrap">
                      {formatDateShort(p.date)}
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="text-sm text-gray-900 leading-snug">{p.item}</p>
                      <p className="text-[11px] text-gray-400">
                        {p.vendor}
                        {p.jobNumber ? ` · ${p.jobNumber}` : ''}
                      </p>
                    </td>
                    <td className="px-5 py-2.5 text-sm font-semibold text-gray-900 text-right whitespace-nowrap">
                      {formatCurrencyFull(p.cost)}
                    </td>
                  </tr>
                ))}
                {report.purchases.length === 0 && (
                  <tr>
                    <td className="px-5 py-8 text-center text-sm text-gray-400">No purchases this month</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Net cash strip */}
      <div className="bg-white rounded-2xl border border-gray-100 px-6 py-5 flex items-center justify-between gap-6 flex-wrap print:break-inside-avoid">
        <div className="flex items-center gap-2">
          <TrendingDown size={16} className="text-gray-400" />
          <p className="text-sm font-semibold text-gray-900">Cash movement this month</p>
        </div>
        <div className="flex items-center gap-8 flex-wrap">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-gray-400">Collected</p>
            <p className="text-lg font-semibold text-emerald-600">+{formatCurrency(stats.amountCollected)}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wide text-gray-400">Parts &amp; equipment</p>
            <p className="text-lg font-semibold text-red-500">−{formatCurrency(report.purchasesTotal)}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wide text-gray-400">Net</p>
            <p className={`text-lg font-semibold ${netCash >= 0 ? 'text-gray-900' : 'text-red-600'}`}>
              {formatCurrency(netCash)}
            </p>
          </div>
        </div>
      </div>

      {/* Quotes */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden print:break-inside-avoid">
        <div className="px-5 py-4 border-b border-gray-50">
          <h3 className="font-semibold text-gray-900">Quotes Sent</h3>
          <p className="text-xs text-gray-400 mt-0.5">
            {quoteSummary.sent} sent · {quoteSummary.closeRate.toFixed(0)}% close rate
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 px-5 py-5">
          {[
            { label: 'Closed', count: quoteSummary.closed, value: quoteSummary.closedValue, icon: CheckCircle2, style: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
            { label: 'Still unsold', count: quoteSummary.open, value: quoteSummary.openValue, icon: Clock, style: 'border-amber-200 bg-amber-50 text-amber-700' },
            { label: 'Declined', count: quoteSummary.declined, value: quoteSummary.declinedValue, icon: XCircle, style: 'border-gray-200 bg-gray-50 text-gray-600' },
          ].map(b => (
            <div key={b.label} className={`rounded-xl border p-4 ${b.style}`}>
              <div className="flex items-center gap-1.5">
                <b.icon size={13} />
                <p className="text-xs font-semibold">{b.label}</p>
              </div>
              <p className="text-2xl font-semibold text-gray-900 mt-2 leading-none">
                {formatCurrency(b.value)}
              </p>
              <p className="text-xs text-gray-500 mt-1.5">
                {b.count} quote{b.count === 1 ? '' : 's'}
              </p>
            </div>
          ))}
        </div>

        <div className="overflow-x-auto max-h-[360px] overflow-y-auto print:max-h-none print:overflow-visible border-t border-gray-50">
          <table className="w-full min-w-[620px]">
            <thead className="sticky top-0 bg-white z-10">
              <tr className="border-b border-gray-100">
                {['Quote', 'Customer', 'Sent', 'Tier chosen', 'Value', 'Status'].map(h => (
                  <th
                    key={h}
                    className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider first:pl-5 last:pr-5"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {report.quotes.map(q => (
                <tr key={q.id} className="hover:bg-gray-50/70 transition-colors">
                  <td className="pl-5 pr-4 py-3 text-xs font-mono text-gray-400">{q.number}</td>
                  <td className="px-4 py-3 text-sm font-medium text-gray-900">{q.customer}</td>
                  <td className="px-4 py-3 text-xs text-gray-500">{formatDateShort(q.sentAt)}</td>
                  <td className="px-4 py-3 text-sm text-gray-600 capitalize">{q.selectedTier ?? '—'}</td>
                  <td className="px-4 py-3 text-sm font-semibold text-gray-900">
                    {formatCurrencyFull(q.amount)}
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full border capitalize ${
                        q.status === 'accepted' ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : q.status === 'declined' ? 'bg-gray-100 text-gray-600 border-gray-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {q.status === 'sent' ? 'unsold' : q.status}
                    </span>
                  </td>
                </tr>
              ))}
              {report.quotes.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-gray-400">
                    No quotes sent this month
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-[11px] text-gray-400 text-center pb-2">
        {company.name} · {report.label} · Generated {new Date().toLocaleDateString('en-US', { dateStyle: 'long' })} · All
        figures computed from the operations database.
      </p>
    </div>
  )
}
