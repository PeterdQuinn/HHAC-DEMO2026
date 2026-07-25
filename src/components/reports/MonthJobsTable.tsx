'use client'

import { useMemo, useState } from 'react'
import { ArrowUpDown } from 'lucide-react'
import { jobStatusBadge } from '@/components/ui/Badge'
import { formatCurrency } from '@/lib/utils'
import { formatDateShort } from '@/lib/format'
import type { MonthReport } from '@/lib/queries/reports'

type Job = MonthReport['jobs'][number]
type SortKey = 'date' | 'customer' | 'tech' | 'serviceType' | 'status' | 'amount'

const COLUMNS: { key: SortKey; label: string; align?: 'right' }[] = [
  { key: 'date', label: 'Date' },
  { key: 'customer', label: 'Customer' },
  { key: 'tech', label: 'Technician' },
  { key: 'serviceType', label: 'Job Type' },
  { key: 'status', label: 'Status' },
  { key: 'amount', label: 'Amount', align: 'right' },
]

export default function MonthJobsTable({ jobs }: { jobs: Job[] }) {
  const [sort, setSort] = useState<SortKey>('date')
  const [dir, setDir] = useState<'asc' | 'desc'>('asc')

  const sorted = useMemo(() => {
    const factor = dir === 'asc' ? 1 : -1
    return [...jobs].sort((a, b) => {
      if (sort === 'amount') return (a.amount - b.amount) * factor
      if (sort === 'date') return (new Date(a.date).getTime() - new Date(b.date).getTime()) * factor
      return String(a[sort] ?? '').localeCompare(String(b[sort] ?? '')) * factor
    })
  }, [jobs, sort, dir])

  const toggle = (key: SortKey) => {
    if (key === sort) setDir(d => (d === 'asc' ? 'desc' : 'asc'))
    else {
      setSort(key)
      setDir(key === 'amount' ? 'desc' : 'asc')
    }
  }

  const total = jobs.reduce((a, j) => a + j.amount, 0)

  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden print:break-inside-auto">
      <div className="px-5 py-4 border-b border-gray-50 flex items-center justify-between flex-wrap gap-2">
        <div>
          <h3 className="font-semibold text-gray-900">Jobs This Month</h3>
          <p className="text-xs text-gray-400 mt-0.5">
            Every job on the board — {jobs.length} total
          </p>
        </div>
        <p className="text-sm font-semibold text-gray-900">{formatCurrency(total)}</p>
      </div>

      <div className="overflow-x-auto max-h-[560px] overflow-y-auto print:max-h-none print:overflow-visible">
        <table className="w-full min-w-[760px]">
          <thead className="sticky top-0 bg-white z-10">
            <tr className="border-b border-gray-100">
              <th className="pl-5 pr-3 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">
                Job
              </th>
              {COLUMNS.map(col => (
                <th
                  key={col.key}
                  className={`px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider last:pr-5 ${
                    col.align === 'right' ? 'text-right' : 'text-left'
                  }`}
                >
                  <button
                    onClick={() => toggle(col.key)}
                    className={`inline-flex items-center gap-1 hover:text-gray-700 transition-colors ${
                      sort === col.key ? 'text-gray-900' : ''
                    }`}
                  >
                    {col.label}
                    <ArrowUpDown size={11} className={sort === col.key ? 'opacity-100' : 'opacity-30'} />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {sorted.map(job => (
              <tr key={job.id} className="hover:bg-gray-50/70 transition-colors">
                <td className="pl-5 pr-3 py-3 text-xs font-mono text-gray-400">{job.number}</td>
                <td className="px-4 py-3 text-sm text-gray-500 whitespace-nowrap">{formatDateShort(job.date)}</td>
                <td className="px-4 py-3 text-sm font-medium text-gray-900">{job.customer}</td>
                <td className="px-4 py-3 text-sm text-gray-600">{job.tech ?? '—'}</td>
                <td className="px-4 py-3 text-sm text-gray-600">
                  {job.serviceType}
                  <span className="text-xs text-gray-400 ml-1.5">{job.category}</span>
                </td>
                <td className="px-4 py-3">{jobStatusBadge(job.status)}</td>
                <td className="px-5 py-3 text-sm font-semibold text-gray-900 text-right">
                  {job.amount ? formatCurrency(job.amount) : <span className="text-gray-300">—</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
