'use client'

import { useRouter } from 'next/navigation'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts'
import { MousePointerClick } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import type { MonthlyPoint } from '@/lib/queries/reports'

interface Props {
  data: MonthlyPoint[]
}

/**
 * Every bar is a link into the month drill-down. The cursor and the hint chip
 * exist because a chart that navigates has to say so.
 */
export default function MonthlyRevenueChart({ data }: Props) {
  const router = useRouter()
  const max = Math.max(...data.map(d => d.revenue), 1)

  const open = (key?: string) => {
    if (key) router.push(`/dashboard/reports/${key}`)
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div>
          <h3 className="font-semibold text-gray-900">Monthly Revenue — Last 12 Months</h3>
          <p className="text-sm text-gray-500 mt-0.5">Completed job revenue per month</p>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-medium text-brand bg-brand-50 border border-brand-200 px-3 py-1.5 rounded-lg">
          <MousePointerClick size={13} /> Click any month for the full report
        </div>
      </div>

      <div className="h-60">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 4, right: 4, left: -16, bottom: 0 }}
            onClick={state => {
              const point = state?.activePayload?.[0]?.payload as MonthlyPoint | undefined
              open(point?.key)
            }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#F0EFEC" />
            <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
            <YAxis
              tick={{ fontSize: 12, fill: '#9CA3AF' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={v => `$${(v / 1000).toFixed(0)}k`}
            />
            <Tooltip
              cursor={{ fill: 'rgba(232, 88, 26, 0.06)' }}
              formatter={(v: number) => [formatCurrency(v), 'Revenue']}
              labelFormatter={(_l, p) => (p?.[0]?.payload as MonthlyPoint)?.label ?? ''}
              contentStyle={{ borderRadius: 12, border: '1px solid #E5E7EB', fontSize: 13 }}
            />
            <Bar dataKey="revenue" radius={[6, 6, 0, 0]} className="cursor-pointer">
              {data.map(d => (
                <Cell key={d.key} fill={d.revenue >= max ? '#E8581A' : '#F5C8B3'} className="cursor-pointer" />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* The same data as a keyboard-reachable list — the chart alone isn't accessible. */}
      <div className="mt-5 border-t border-gray-50 pt-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-2">
          Month-by-month
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2">
          {[...data].reverse().map(m => (
            <button
              key={m.key}
              onClick={() => open(m.key)}
              className="group flex items-center justify-between gap-2 text-left px-3 py-2 rounded-xl border border-gray-100 hover:border-brand-200 hover:bg-brand-50/40 transition-colors"
            >
              <span className="text-sm text-gray-600 group-hover:text-gray-900">{m.label}</span>
              <span className="text-sm font-semibold text-gray-900">{formatCurrency(m.revenue)}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
