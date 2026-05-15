'use client'

import { useState } from 'react'
import { Download, RefreshCw, Plus, Search } from 'lucide-react'
import { invoices, type InvoiceStatus } from '@/lib/data'
import { invoiceStatusBadge, qbStatusBadge } from '@/components/ui/Badge'
import { formatCurrencyFull } from '@/lib/utils'

const FILTERS: (InvoiceStatus | 'all')[] = ['all', 'paid', 'sent', 'overdue', 'draft']

export default function InvoicesPage() {
  const [filter, setFilter] = useState<InvoiceStatus | 'all'>('all')
  const [search, setSearch]  = useState('')

  const filtered = invoices.filter(inv => {
    const matchStatus = filter === 'all' || inv.status === filter
    const q = search.toLowerCase()
    const matchSearch = !q || inv.customer.toLowerCase().includes(q) || inv.id.toLowerCase().includes(q)
    return matchStatus && matchSearch
  })

  const totalPaid    = invoices.filter(i => i.status === 'paid').reduce((a, i) => a + i.amount, 0)
  const totalPending = invoices.filter(i => i.status === 'sent' || i.status === 'draft').reduce((a, i) => a + i.amount, 0)
  const totalOverdue = invoices.filter(i => i.status === 'overdue').reduce((a, i) => a + i.amount, 0)
  const pendingQB    = invoices.filter(i => i.qbStatus === 'pending').length

  return (
    <div className="space-y-5 animate-fade-in">

      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Collected',  value: formatCurrencyFull(totalPaid),    sub: `${invoices.filter(i=>i.status==='paid').length} invoices` },
          { label: 'Pending Payment',  value: formatCurrencyFull(totalPending), sub: `${invoices.filter(i=>i.status==='sent'||i.status==='draft').length} invoices` },
          { label: 'Overdue',          value: formatCurrencyFull(totalOverdue), sub: `${invoices.filter(i=>i.status==='overdue').length} invoices`, alert: true },
          { label: 'QB Sync Pending',  value: `${pendingQB}`,                  sub: 'awaiting export' },
        ].map(s => (
          <div key={s.label} className={`bg-white rounded-2xl border p-4 ${s.alert && totalOverdue > 0 ? 'border-red-100' : 'border-gray-100'}`}>
            <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">{s.label}</p>
            <p className={`text-xl font-semibold mt-1 ${s.alert && totalOverdue > 0 ? 'text-red-600' : 'text-gray-900'}`}>{s.value}</p>
            <p className="text-xs text-gray-400 mt-0.5">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* QB Sync Banner */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-5 py-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <p className="text-sm font-medium text-emerald-800">QuickBooks is connected and syncing</p>
          <p className="text-xs text-emerald-600 hidden sm:block">Last sync: 3 minutes ago · {invoices.filter(i=>i.qbStatus==='synced').length} invoices synced</p>
        </div>
        <button className="flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-white border border-emerald-200 px-3 py-1.5 rounded-lg hover:bg-emerald-50 transition-colors">
          <RefreshCw size={12} /> Sync Now
        </button>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3 py-2.5 w-full sm:w-64">
          <Search size={15} className="text-gray-400 flex-shrink-0" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search invoices…"
            className="text-sm outline-none w-full text-gray-700 placeholder-gray-400"
          />
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <div className="flex gap-1 bg-white border border-gray-100 rounded-xl p-1">
            {FILTERS.map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all capitalize ${filter === f ? 'bg-gray-900 text-white' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
              >
                {f === 'all' ? 'All' : f}
              </button>
            ))}
          </div>
          <button className="flex items-center gap-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 hover:border-gray-300 px-4 py-2.5 rounded-xl transition-colors">
            <Download size={14} />
          </button>
          <button className="flex items-center gap-2 text-sm font-semibold text-white bg-brand hover:bg-brand-600 px-4 py-2.5 rounded-xl transition-colors">
            <Plus size={14} /> New Invoice
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px]">
            <thead>
              <tr className="border-b border-gray-100">
                {['Invoice', 'Customer', 'Job Type', 'Technician', 'Issued', 'Due', 'QB Status', 'Amount', 'Status'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider first:pl-5 last:pr-5">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.length === 0 && (
                <tr><td colSpan={9} className="px-5 py-12 text-center text-gray-400 text-sm">No invoices found</td></tr>
              )}
              {filtered.map(inv => (
                <tr key={inv.id} className="hover:bg-gray-50/70 transition-colors cursor-pointer">
                  <td className="pl-5 pr-4 py-3.5 text-xs font-mono text-gray-400">{inv.id}</td>
                  <td className="px-4 py-3.5 text-sm font-medium text-gray-900">{inv.customer}</td>
                  <td className="px-4 py-3.5 text-sm text-gray-600">{inv.jobType}</td>
                  <td className="px-4 py-3.5 text-sm text-gray-600">{inv.techName}</td>
                  <td className="px-4 py-3.5 text-xs text-gray-500">{inv.issued}</td>
                  <td className={`px-4 py-3.5 text-xs font-medium ${inv.status === 'overdue' ? 'text-red-600' : 'text-gray-500'}`}>{inv.due}</td>
                  <td className="px-4 py-3.5">{qbStatusBadge(inv.qbStatus)}</td>
                  <td className="px-4 py-3.5 text-sm font-semibold text-gray-900">{formatCurrencyFull(inv.amount)}</td>
                  <td className="px-5 py-3.5">{invoiceStatusBadge(inv.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-5 py-3 border-t border-gray-50">
          <p className="text-xs text-gray-400">{filtered.length} of {invoices.length} invoices</p>
        </div>
      </div>
    </div>
  )
}
