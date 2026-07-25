'use client'

import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { formatCurrency } from '@/lib/utils'

interface RevenueChartProps {
  data: { day: string; revenue: number; jobs: number }[]
  total: number
}

export default function RevenueChart({ data, total }: RevenueChartProps) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5">
      <div className="flex items-center justify-between mb-1">
        <div>
          <h3 className="font-semibold text-gray-900">Revenue This Week</h3>
          <p className="text-sm text-gray-500 mt-0.5">Daily billing totals — live from Postgres</p>
        </div>
        <div className="text-right">
          <p className="text-xl font-semibold text-gray-900">{formatCurrency(total)}</p>
          <p className="text-xs text-gray-400 font-medium">last 7 days</p>
        </div>
      </div>
      <div className="mt-4 h-52">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#E8581A" stopOpacity={0.18} />
                <stop offset="100%" stopColor="#E8581A" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#F0EFEC" />
            <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
            <YAxis
              tick={{ fontSize: 12, fill: '#9CA3AF' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={v => `$${(v / 1000).toFixed(0)}k`}
            />
            <Tooltip
              formatter={(v: number) => [formatCurrency(v), 'Revenue']}
              labelStyle={{ fontWeight: 600, color: '#111' }}
              contentStyle={{ borderRadius: 12, border: '1px solid #E5E7EB', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontSize: 13 }}
            />
            <Area type="monotone" dataKey="revenue" stroke="#E8581A" strokeWidth={2.5} fill="url(#revGrad)" dot={false} activeDot={{ r: 5, fill: '#E8581A' }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
