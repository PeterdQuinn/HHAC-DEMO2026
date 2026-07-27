'use client'

import { useMemo, useState } from 'react'
import { Search, AlertTriangle } from 'lucide-react'
import { invoiceStatusBadge, qbStatusBadge } from '@/components/ui/Badge'
import { formatCurrencyFull } from '@/lib/utils'
import { formatDate } from '@/lib/format'
import type { InvoiceRow, AgingBucket } from '@/lib/queries/invoices'

const FILTERS = ['all', 'paid', 'sent', 'overdue', 'draft'] as const
type Filter = (typeof FILTERS)[number]

export default function InvoicesTable({
  invoices,
  initialBucket,
}: {
  invoices: InvoiceRow[]
  initialBucket?: AgingBucket
}) {
  const [filter, setFilter] = useState<Filter>('all')
  const [bucket, setBucket] = useState<AgingBucket | null>(initialBucket ?? null)
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return invoices.filter(inv => {
      if (filter === 'overdue' ? !inv.overdue : filter !== 'all' && inv.status !== filter) return false
      if (bucket && inv.bucket !== bucket) return false
      if (!q) return true
      return inv.customer.toLowerCase().includes(q) || inv.number.toLowerCase().includes(q)
    })
  }, [invoices, filter, bucket, search])

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3 py-2.5 w-full sm:w-64">
          <Search size={15} className="text-gray-500 flex-shrink-0" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search invoices…"
            className="text-sm outline-none w-full text-gray-700 placeholder-gray-500"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="flex gap-1 bg-white border border-gray-100 rounded-xl p-1">
            {FILTERS.map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all capitalize ${
                  filter === f ? 'bg-gray-900 text-white' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                }`}
              >
                {f === 'all' ? 'All' : f}
              </button>
            ))}
          </div>
          {bucket && (
            <button
              onClick={() => setBucket(null)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-brand-600 text-white"
            >
              Aging: {bucket} days ✕
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="scroll-x">
          <table className="w-full min-w-[900px]">
            <thead>
              <tr className="border-b border-gray-100">
                {['Invoice', 'Customer', 'Job Type', 'Technician', 'Issued', 'Due', 'Age', 'QB Status', 'Amount', 'Status'].map(h => (
                  <th
                    key={h}
                    className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider first:pl-5 last:pr-5"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={10} className="px-5 py-14 text-center text-gray-600 text-base">
                    No invoices match. Try the “All” tab or clear the search box.
                  </td>
                </tr>
              )}
              {filtered.slice(0, 120).map(inv => (
                <tr
                  key={inv.id}
                  className={`hover:bg-gray-50/70 transition-colors ${inv.overdue ? 'bg-red-50/40' : ''}`}
                >
                  <td className="pl-5 pr-4 py-3.5 text-xs font-mono text-gray-500">{inv.number}</td>
                  <td className="px-4 py-3.5 text-sm font-medium text-gray-900">{inv.customer}</td>
                  <td className="px-4 py-3.5 text-sm text-gray-600">{inv.jobType ?? '—'}</td>
                  <td className="px-4 py-3.5 text-sm text-gray-600">{inv.tech ?? '—'}</td>
                  <td className="px-4 py-3.5 text-xs text-gray-500">{formatDate(inv.issuedAt)}</td>
                  <td className={`px-4 py-3.5 text-xs font-medium ${inv.overdue ? 'text-red-600' : 'text-gray-500'}`}>
                    <span className="inline-flex items-center gap-1">
                      {inv.overdue && <AlertTriangle size={11} />}
                      {formatDate(inv.dueAt)}
                    </span>
                    {inv.overdue && (
                      <span className="block text-xs text-red-600 mt-0.5">
                        {inv.daysPastDue}d past due
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-gray-500">
                    {inv.status === 'paid' ? <span className="text-gray-500">—</span> : `${inv.ageDays}d`}
                  </td>
                  <td className="px-4 py-3.5">{qbStatusBadge(inv.qbStatus)}</td>
                  <td className="px-4 py-3.5 text-sm font-semibold text-gray-900">
                    {formatCurrencyFull(inv.amount)}
                  </td>
                  <td className="px-5 py-3.5">{invoiceStatusBadge(inv.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-5 py-3 border-t border-gray-50">
          <p className="text-xs text-gray-500">
            Showing {Math.min(filtered.length, 120)} of {filtered.length} matching · {invoices.length} total
          </p>
        </div>
      </div>
    </div>
  )
}
