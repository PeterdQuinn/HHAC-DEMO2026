'use client'

import { useState } from 'react'
import { Search, Filter, Download, Plus } from 'lucide-react'
import { jobs, type JobStatus } from '@/lib/data'
import { jobStatusBadge } from '@/components/ui/Badge'
import { formatCurrency } from '@/lib/utils'

const ALL_STATUSES: (JobStatus | 'all')[] = ['all', 'pending', 'dispatched', 'in-progress', 'completed', 'cancelled']

const statusLabels: Record<string, string> = {
  all: 'All Jobs', pending: 'Pending', dispatched: 'Dispatched',
  'in-progress': 'In Progress', completed: 'Completed', cancelled: 'Cancelled',
}

export default function JobsPage() {
  const [filter, setFilter]   = useState<JobStatus | 'all'>('all')
  const [search, setSearch]   = useState('')

  const filtered = jobs.filter(j => {
    const matchStatus = filter === 'all' || j.status === filter
    const q = search.toLowerCase()
    const matchSearch = !q || j.customer.toLowerCase().includes(q) || j.id.toLowerCase().includes(q) || j.tech.toLowerCase().includes(q) || j.type.toLowerCase().includes(q)
    return matchStatus && matchSearch
  })

  const countFor = (s: string) => s === 'all' ? jobs.length : jobs.filter(j => j.status === s).length

  return (
    <div className="space-y-5 animate-fade-in">

      {/* Top bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3 py-2.5 w-full sm:w-72">
          <Search size={15} className="text-gray-400 flex-shrink-0" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search jobs, customers, techs…"
            className="text-sm outline-none w-full text-gray-700 placeholder-gray-400"
          />
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button className="flex items-center gap-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 hover:border-gray-300 px-4 py-2.5 rounded-xl transition-colors">
            <Filter size={14} /> Filter
          </button>
          <button className="flex items-center gap-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 hover:border-gray-300 px-4 py-2.5 rounded-xl transition-colors">
            <Download size={14} /> Export
          </button>
          <button className="flex items-center gap-2 text-sm font-semibold text-white bg-brand hover:bg-brand-600 px-4 py-2.5 rounded-xl transition-colors">
            <Plus size={14} /> New Job
          </button>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 bg-white border border-gray-100 rounded-xl p-1 overflow-x-auto">
        {ALL_STATUSES.map(s => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
              filter === s
                ? 'bg-gray-900 text-white shadow-sm'
                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            {statusLabels[s]}
            <span className={`text-xs px-1.5 py-0.5 rounded-full ${filter === s ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'}`}>
              {countFor(s)}
            </span>
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px]">
            <thead>
              <tr className="border-b border-gray-100">
                {['Job ID', 'Customer', 'Type', 'Technician', 'Scheduled', 'Status', 'Amount'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider first:pl-5 last:pr-5 last:text-right">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-gray-400 text-sm">No jobs found</td>
                </tr>
              )}
              {filtered.map(job => (
                <tr key={job.id} className="hover:bg-gray-50/70 transition-colors cursor-pointer">
                  <td className="px-5 py-3.5 text-xs font-mono text-gray-400">{job.id}</td>
                  <td className="px-4 py-3.5">
                    <p className="text-sm font-medium text-gray-900">{job.customer}</p>
                    <p className="text-xs text-gray-400 mt-0.5 truncate max-w-[180px]">{job.address}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="text-sm text-gray-700">{job.type}</span>
                  </td>
                  <td className="px-4 py-3.5 text-sm text-gray-700">{job.tech}</td>
                  <td className="px-4 py-3.5 text-sm text-gray-500">{job.scheduledTime}</td>
                  <td className="px-4 py-3.5">{jobStatusBadge(job.status)}</td>
                  <td className="px-5 py-3.5 text-sm font-semibold text-gray-900 text-right">
                    {job.amount ? formatCurrency(job.amount) : <span className="text-gray-300">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Table footer */}
        <div className="px-5 py-3 border-t border-gray-50 flex items-center justify-between">
          <p className="text-xs text-gray-400">{filtered.length} of {jobs.length} jobs</p>
          <div className="flex items-center gap-1">
            {[1, 2, 3].map(n => (
              <button key={n} className={`w-7 h-7 rounded-lg text-xs font-medium transition-colors ${n === 1 ? 'bg-brand text-white' : 'text-gray-500 hover:bg-gray-100'}`}>{n}</button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
