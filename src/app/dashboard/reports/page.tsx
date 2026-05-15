'use client'

import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  AreaChart, Area, Cell, PieChart, Pie, Legend,
} from 'recharts'
import { revenueMonthly, technicians, jobTypeBreakdown } from '@/lib/data'
import { formatCurrency } from '@/lib/utils'
import { TrendingUp, Star } from 'lucide-react'

export default function ReportsPage() {
  const totalRevYear = revenueMonthly.reduce((a, m) => a + m.revenue, 0)
  const avgMonthly   = Math.round(totalRevYear / 12)
  const bestMonth    = revenueMonthly.reduce((a, m) => m.revenue > a.revenue ? m : a)

  return (
    <div className="space-y-6 animate-fade-in">

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
        {[
          { label: 'YTD Revenue',     value: formatCurrency(totalRevYear), highlight: true  },
          { label: 'Avg / Month',     value: formatCurrency(avgMonthly),   highlight: false },
          { label: 'Best Month',      value: bestMonth.month,              highlight: false },
          { label: 'Total Jobs',      value: '1,842',                      highlight: false },
          { label: 'Completion Rate', value: '94.2%',                      highlight: false },
          { label: 'Avg Job Value',   value: '$312',                       highlight: false },
        ].map(s => (
          <div key={s.label} className={`rounded-2xl border p-4 ${s.highlight ? 'bg-brand border-brand-600' : 'bg-white border-gray-100'}`}>
            <p className={`text-[11px] font-medium uppercase tracking-wide ${s.highlight ? 'text-brand-100' : 'text-gray-400'}`}>{s.label}</p>
            <p className={`text-xl font-semibold mt-1 ${s.highlight ? 'text-white' : 'text-gray-900'}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Monthly Revenue Bar Chart */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-semibold text-gray-900">Monthly Revenue — Last 12 Months</h3>
            <p className="text-sm text-gray-500 mt-0.5">Total billed per month</p>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 bg-emerald-50 border border-emerald-100 px-3 py-1.5 rounded-lg">
            <TrendingUp size={13} /> +22% YoY
          </div>
        </div>
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={revenueMonthly} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F0EFEC" />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#9CA3AF' }} axisLine={false} tickLine={false}
                tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
              <Tooltip
                formatter={(v: number) => [formatCurrency(v), 'Revenue']}
                contentStyle={{ borderRadius: 12, border: '1px solid #E5E7EB', fontSize: 13 }}
              />
              <Bar dataKey="revenue" fill="#E8581A" radius={[6,6,0,0]}>
                {revenueMonthly.map((_, i) => (
                  <Cell key={i} fill={i === revenueMonthly.length - 1 ? '#E8581A' : '#F5C8B3'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

        {/* Job type pie */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <h3 className="font-semibold text-gray-900 mb-1">Revenue by Job Type</h3>
          <p className="text-sm text-gray-500 mb-4">Proportional breakdown — all time</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={jobTypeBreakdown} cx="42%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                  {jobTypeBreakdown.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip formatter={(v: number) => [`${v}%`, '']} contentStyle={{ borderRadius: 10, border: '1px solid #E5E7EB', fontSize: 13 }} />
                <Legend layout="vertical" verticalAlign="middle" align="right" iconType="circle" iconSize={8}
                  formatter={v => <span style={{ fontSize: 12, color: '#6B7280' }}>{v}</span>} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Tech performance */}
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-50">
            <h3 className="font-semibold text-gray-900">Technician Performance</h3>
            <p className="text-sm text-gray-500 mt-0.5">Ranked by total completed jobs</p>
          </div>
          <div className="divide-y divide-gray-50">
            {[...technicians].sort((a, b) => b.completedJobs - a.completedJobs).map((tech, i) => (
              <div key={tech.id} className="flex items-center gap-3 px-5 py-3">
                <span className="text-xs font-bold text-gray-300 w-4">{i + 1}</span>
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0" style={{ backgroundColor: tech.color }}>
                  {tech.initials}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900">{tech.name}</p>
                  <div className="flex items-center gap-1 mt-0.5">
                    <div className="h-1.5 bg-gray-100 rounded-full flex-1 overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${(tech.completedJobs / 850) * 100}%`, backgroundColor: tech.color }} />
                    </div>
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-semibold text-gray-900">{tech.completedJobs.toLocaleString()}</p>
                  <div className="flex items-center gap-1 justify-end">
                    <Star size={10} className="text-amber-400 fill-amber-400" />
                    <span className="text-xs text-gray-400">{tech.rating}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
