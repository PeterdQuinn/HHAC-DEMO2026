import Link from 'next/link'
import { Star, TrendingUp, ArrowRight } from 'lucide-react'
import MonthlyRevenueChart from '@/components/charts/MonthlyRevenueChart'
import { formatCurrency } from '@/lib/utils'
import { getMonthlyRevenue, getReportKpis, getCategoryBreakdown } from '@/lib/queries/reports'
import { getTechnicianLeaderboard } from '@/lib/queries/people'

export default async function ReportsPage() {
  const [monthly, kpis, categories, leaderboard] = await Promise.all([
    getMonthlyRevenue(),
    getReportKpis(),
    getCategoryBreakdown(),
    getTechnicianLeaderboard(),
  ])

  const maxJobs = Math.max(...leaderboard.map(t => t.lifetimeJobs), 1)
  const categoryTotal = categories.reduce((a, c) => a + c.value, 0)

  return (
    <div className="space-y-6 animate-fade-in">
      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
        {[
          { label: '12-Mo Revenue', value: formatCurrency(kpis.totalRevenue), highlight: true },
          { label: 'Avg / Month', value: formatCurrency(kpis.avgMonthly) },
          { label: 'Best Month', value: kpis.bestMonth?.month ?? '—' },
          { label: 'Jobs Completed', value: kpis.completedJobs.toLocaleString() },
          { label: 'Completion Rate', value: `${kpis.completionRate.toFixed(1)}%` },
          { label: 'Avg Job Value', value: formatCurrency(kpis.avgJobValue) },
        ].map(s => (
          <div
            key={s.label}
            className={`rounded-2xl border p-4 ${s.highlight ? 'bg-brand border-brand-600' : 'bg-white border-gray-100'}`}
          >
            <p
              className={`text-[11px] font-medium uppercase tracking-wide ${
                s.highlight ? 'text-brand-100' : 'text-gray-400'
              }`}
            >
              {s.label}
            </p>
            <p className={`text-xl font-semibold mt-1 ${s.highlight ? 'text-white' : 'text-gray-900'}`}>
              {s.value}
            </p>
          </div>
        ))}
      </div>

      <MonthlyRevenueChart data={monthly} />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Revenue by category */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <div className="flex items-center justify-between mb-1">
            <div>
              <h3 className="font-semibold text-gray-900">Revenue by Service Type</h3>
              <p className="text-sm text-gray-500 mt-0.5">Trailing 12 months</p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 bg-emerald-50 border border-emerald-100 px-3 py-1.5 rounded-lg">
              <TrendingUp size={13} /> {formatCurrency(categoryTotal)}
            </div>
          </div>
          <div className="mt-5 space-y-4">
            {categories.map(c => (
              <div key={c.category}>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                    <span className="text-sm font-medium text-gray-700">{c.name}</span>
                    <span className="text-xs text-gray-400">{c.jobs} jobs</span>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-semibold text-gray-900">{formatCurrency(c.value)}</span>
                    <span className="text-xs text-gray-400 ml-2">{c.percent.toFixed(1)}%</span>
                  </div>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${c.percent}%`, backgroundColor: c.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Tech leaderboard */}
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-50">
            <h3 className="font-semibold text-gray-900">Technician Performance</h3>
            <p className="text-sm text-gray-500 mt-0.5">Ranked by lifetime completed jobs</p>
          </div>
          <div className="divide-y divide-gray-50">
            {leaderboard.map((tech, i) => (
              <div key={tech.id} className="flex items-center gap-3 px-5 py-3">
                <span className="text-xs font-bold text-gray-300 w-4">{i + 1}</span>
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                  style={{ backgroundColor: tech.color }}
                >
                  {tech.initials}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900">{tech.name}</p>
                  <div className="h-1.5 bg-gray-100 rounded-full mt-1 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${(tech.lifetimeJobs / maxJobs) * 100}%`, backgroundColor: tech.color }}
                    />
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-semibold text-gray-900">{tech.lifetimeJobs.toLocaleString()}</p>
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

      {/* Month list */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-50">
          <h3 className="font-semibold text-gray-900">Monthly Detail</h3>
          <p className="text-sm text-gray-500 mt-0.5">Open any month for the full report</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px]">
            <thead>
              <tr className="border-b border-gray-100">
                {['Month', 'Jobs Completed', 'Revenue', 'Avg Job Value', ''].map(h => (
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
              {[...monthly].reverse().map(m => (
                <tr key={m.key} className="hover:bg-gray-50/70 transition-colors group">
                  <td className="pl-5 pr-4 py-3.5">
                    <Link href={`/dashboard/reports/${m.key}`} className="text-sm font-medium text-gray-900 hover:text-brand">
                      {m.label}
                    </Link>
                  </td>
                  <td className="px-4 py-3.5 text-sm text-gray-600">{m.jobs}</td>
                  <td className="px-4 py-3.5 text-sm font-semibold text-gray-900">{formatCurrency(m.revenue)}</td>
                  <td className="px-4 py-3.5 text-sm text-gray-600">
                    {m.jobs > 0 ? formatCurrency(Math.round(m.revenue / m.jobs)) : '—'}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Link
                      href={`/dashboard/reports/${m.key}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline whitespace-nowrap"
                    >
                      View report <ArrowRight size={12} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
