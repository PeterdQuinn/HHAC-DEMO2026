'use client'

import { useMemo, useState } from 'react'
import { Search, CheckCircle2, PhoneIncoming } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { formatDate } from '@/lib/format'
import type { CustomerRow } from '@/lib/queries/people'

export default function CustomersTable({ customers }: { customers: CustomerRow[] }) {
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return customers
    return customers.filter(
      c =>
        c.name.toLowerCase().includes(q) ||
        (c.email ?? '').toLowerCase().includes(q) ||
        (c.phone ?? '').includes(q),
    )
  }, [customers, search])

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3 py-2.5 w-full sm:w-72">
        <Search size={15} className="text-gray-400 flex-shrink-0" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by name, email or phone…"
          className="text-sm outline-none w-full text-gray-700 placeholder-gray-400"
        />
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead>
              <tr className="border-b border-gray-100">
                {['Customer', 'Phone', 'Last Service', 'Total Jobs', 'Total Spent', 'Source', 'Membership'].map(h => (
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
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-gray-400 text-sm">
                    No customers found
                  </td>
                </tr>
              )}
              {filtered.map(c => {
                const initials = c.name.split(' ').map(n => n[0]).join('').slice(0, 2)
                const isLead = c.source === 'missed-call'
                return (
                  <tr
                    key={c.id}
                    className={`hover:bg-gray-50/70 transition-colors ${isLead ? 'bg-brand-50/40' : ''}`}
                  >
                    <td className="pl-5 pr-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-8 h-8 rounded-full text-white flex items-center justify-center text-xs font-semibold flex-shrink-0 ${
                            isLead ? 'bg-brand' : 'bg-gray-900'
                          }`}
                        >
                          {initials}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">{c.name}</p>
                          <p className="text-xs text-gray-400">{c.email ?? '—'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-gray-600">{c.phone ?? '—'}</td>
                    <td className="px-4 py-3.5 text-sm text-gray-600">
                      {c.lastService ? formatDate(c.lastService) : <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-4 py-3.5 text-sm text-gray-700 font-medium">{c.totalJobs}</td>
                    <td className="px-4 py-3.5 text-sm font-semibold text-gray-900">
                      {formatCurrency(c.totalSpent)}
                    </td>
                    <td className="px-4 py-3.5">
                      {isLead ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand bg-brand-50 border border-brand-200 px-2 py-0.5 rounded-full">
                          <PhoneIncoming size={11} /> New lead
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">QuickBooks</span>
                      )}
                    </td>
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
          <p className="text-xs text-gray-400">
            {filtered.length} of {customers.length} customers
          </p>
        </div>
      </div>
    </div>
  )
}
