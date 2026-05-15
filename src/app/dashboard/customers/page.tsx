'use client'

import { useState } from 'react'
import { Search, Plus, Download, CheckCircle2 } from 'lucide-react'
import { customers } from '@/lib/data'
import { formatCurrency } from '@/lib/utils'

export default function CustomersPage() {
  const [search, setSearch] = useState('')

  const filtered = customers.filter(c => {
    const q = search.toLowerCase()
    return !q || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.phone.includes(q)
  })

  const members = customers.filter(c => c.membership).length

  return (
    <div className="space-y-5 animate-fade-in">

      {/* Summary bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Customers',     value: customers.length },
          { label: 'Members',             value: members           },
          { label: 'Avg Jobs / Customer', value: (customers.reduce((a,c)=>a+c.totalJobs,0)/customers.length).toFixed(1) },
          { label: 'Total Revenue',       value: formatCurrency(customers.reduce((a,c)=>a+c.totalSpent,0)) },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-2xl border border-gray-100 p-4">
            <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">{s.label}</p>
            <p className="text-2xl font-semibold text-gray-900 mt-1">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3 py-2.5 w-full sm:w-72">
          <Search size={15} className="text-gray-400 flex-shrink-0" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name, email or phone…"
            className="text-sm outline-none w-full text-gray-700 placeholder-gray-400"
          />
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <button className="flex items-center gap-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 hover:border-gray-300 px-4 py-2.5 rounded-xl transition-colors">
            <Download size={14} /> Export
          </button>
          <button className="flex items-center gap-2 text-sm font-semibold text-white bg-brand hover:bg-brand-600 px-4 py-2.5 rounded-xl transition-colors">
            <Plus size={14} /> Add Customer
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px]">
            <thead>
              <tr className="border-b border-gray-100">
                {['Customer', 'Phone', 'Last Service', 'Total Jobs', 'Total Spent', 'Membership'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider first:pl-5 last:pr-5">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-12 text-center text-gray-400 text-sm">No customers found</td></tr>
              )}
              {filtered.map(c => {
                const initials = c.name.split(' ').map(n => n[0]).join('').slice(0, 2)
                return (
                  <tr key={c.id} className="hover:bg-gray-50/70 transition-colors cursor-pointer">
                    <td className="pl-5 pr-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gray-900 text-white flex items-center justify-center text-xs font-semibold flex-shrink-0">
                          {initials}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">{c.name}</p>
                          <p className="text-xs text-gray-400">{c.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-gray-600">{c.phone}</td>
                    <td className="px-4 py-3.5 text-sm text-gray-600">{c.lastService}</td>
                    <td className="px-4 py-3.5 text-sm text-gray-700 font-medium">{c.totalJobs}</td>
                    <td className="px-4 py-3.5 text-sm font-semibold text-gray-900">{formatCurrency(c.totalSpent)}</td>
                    <td className="px-5 py-3.5">
                      {c.membership ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                          <CheckCircle2 size={11} /> Member
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className="px-5 py-3 border-t border-gray-50">
          <p className="text-xs text-gray-400">{filtered.length} of {customers.length} customers</p>
        </div>
      </div>
    </div>
  )
}
