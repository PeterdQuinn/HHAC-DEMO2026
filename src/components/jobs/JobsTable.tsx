'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Search, FileSignature } from 'lucide-react'
import { jobStatusBadge } from '@/components/ui/Badge'
import { formatCurrency } from '@/lib/utils'
import { formatDate } from '@/lib/format'
import type { JobRow } from '@/lib/queries/jobs'

const STATUSES = ['all', 'pending', 'dispatched', 'in-progress', 'completed', 'cancelled'] as const
type StatusFilter = (typeof STATUSES)[number]

const statusLabels: Record<StatusFilter, string> = {
  all: 'All Jobs',
  pending: 'Pending',
  dispatched: 'Dispatched',
  'in-progress': 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

export default function JobsTable({ jobs, showDate }: { jobs: JobRow[]; showDate: boolean }) {
  const [filter, setFilter] = useState<StatusFilter>('all')
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return jobs.filter(j => {
      if (filter !== 'all' && j.status !== filter) return false
      if (!q) return true
      return (
        j.customer.toLowerCase().includes(q) ||
        j.number.toLowerCase().includes(q) ||
        (j.tech ?? '').toLowerCase().includes(q) ||
        j.serviceType.toLowerCase().includes(q)
      )
    })
  }, [jobs, filter, search])

  const countFor = (s: StatusFilter) => (s === 'all' ? jobs.length : jobs.filter(j => j.status === s).length)

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3 py-2.5 w-full sm:w-72">
          <Search size={15} className="text-gray-500 flex-shrink-0" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search jobs, customers, techs…"
            className="text-sm outline-none w-full text-gray-700 placeholder-gray-500"
          />
        </div>
      </div>

      <div className="scroll-x min-w-0 max-w-full flex gap-1 bg-white border border-gray-100 rounded-xl p-1">
        {STATUSES.map(s => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
              filter === s ? 'bg-gray-900 text-white shadow-sm' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            {statusLabels[s]}
            <span
              className={`text-xs px-1.5 py-0.5 rounded-full ${
                filter === s ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-700'
              }`}
            >
              {countFor(s)}
            </span>
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="scroll-x">
          <table className="w-full min-w-[820px]">
            <thead>
              <tr className="border-b border-gray-100">
                {['Job ID', 'Customer', 'Type', 'Technician', showDate ? 'Date' : 'Scheduled', 'Status', 'Amount', ''].map(h => (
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
                  <td colSpan={8} className="px-5 py-14 text-center text-gray-600 text-base max-w-md mx-auto">
                    No jobs match what you typed. Clear the search box or pick a different status tab above.
                  </td>
                </tr>
              )}
              {filtered.map(job => (
                <tr key={job.id} className="hover:bg-gray-50/70 transition-colors group">
                  <td className="px-5 py-3.5 text-xs font-mono text-gray-500">{job.number}</td>
                  <td className="px-4 py-3.5">
                    <p className="text-sm font-medium text-gray-900">{job.customer}</p>
                    <p className="text-xs text-gray-500 mt-0.5 truncate max-w-[180px]">{job.address}</p>
                  </td>
                  <td className="px-4 py-3.5 text-sm text-gray-700">{job.serviceType}</td>
                  <td className="px-4 py-3.5 text-sm text-gray-700">{job.tech ?? '—'}</td>
                  <td className="px-4 py-3.5 text-sm text-gray-500">
                    {showDate ? formatDate(job.scheduledAt) : job.timeLabel}
                  </td>
                  <td className="px-4 py-3.5">{jobStatusBadge(job.status)}</td>
                  <td className="px-4 py-3.5 text-sm font-semibold text-gray-900 text-right">
                    {job.amount ? formatCurrency(job.amount) : <span className="text-gray-500">—</span>}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Link
                      href={`/dashboard/jobs/${job.id}/quote`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 border border-brand-200 bg-brand-50 hover:bg-brand-600 hover:text-white px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <FileSignature size={12} /> Build Quote
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 border-t border-gray-50">
          <p className="text-xs text-gray-500">
            {filtered.length} of {jobs.length} jobs
          </p>
        </div>
      </div>
    </div>
  )
}
