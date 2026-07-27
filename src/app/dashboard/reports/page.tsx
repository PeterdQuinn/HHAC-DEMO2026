import Link from 'next/link'
import { TrendingUp, ArrowRight } from 'lucide-react'
import MonthlyRevenueChart from '@/components/charts/MonthlyRevenueChart'
import { formatCurrency } from '@/lib/utils'
import { getMonthlyRevenue, getReportKpis, getCategoryBreakdown } from '@/lib/queries/reports'
import { getTechnicianPerformanceAllRanges } from '@/lib/queries/people'
import TechnicianPerformanceTable from '@/components/reports/TechnicianPerformanceTable'

export default async function ReportsPage() {
  const [monthly, kpis, categories, performance] = await Promise.all([
    getMonthlyRevenue(),
    getReportKpis(),
    getCategoryBreakdown(),
    getTechnicianPerformanceAllRanges(),
  ])

  const categoryTotal = categories.reduce((a, c) => a + c.value, 0)

  return (
    <div className="space-y-6 animate-fade-in">
      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
        {[
          { label: 'Revenue, Past Year', value: formatCurrency(kpis.totalRevenue), highlight: true },
          { label: 'Average Month', value: formatCurrency(kpis.avgMonthly) },
          { label: 'Best Month', value: kpis.bestMonth?.month ?? '—' },
          { label: 'Jobs Completed', value: kpis.completedJobs.toLocaleString() },
          { label: 'Completion Rate', value: `${kpis.completionRate.toFixed(1)}%` },
          { label: 'Average Job', value: formatCurrency(kpis.avgJobValue) },
        ].map(s => (
          <div
            key={s.label}
            className={`rounded-2xl border p-4 ${s.highlight ? 'bg-brand-600 border-brand-600' : 'bg-white border-gray-100'}`}
          >
            <p
              className={`text-xs font-medium uppercase tracking-wide ${
                s.highlight ? 'text-brand-50' : 'text-gray-500'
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

      {/* Revenue by category */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5">
        <div className="flex items-center justify-between mb-1">
          <div>
            <h3 className="font-semibold text-gray-900">Revenue by Service Type</h3>
            <p className="text-sm text-gray-500 mt-0.5">Trailing 12 months</p>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-100 px-3 py-1.5 rounded-lg">
            <TrendingUp size={13} /> {formatCurrency(categoryTotal)}
          </div>
        </div>
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
          {categories.map(c => (
            <div key={c.category}>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                  <span className="text-sm font-medium text-gray-700">{c.name}</span>
                  <span className="text-xs text-gray-500">{c.jobs} jobs</span>
                </div>
                <div className="text-right">
                  <span className="text-sm font-semibold text-gray-900">{formatCurrency(c.value)}</span>
                  <span className="text-xs text-gray-500 ml-2">{c.percent.toFixed(1)}%</span>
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

      <TechnicianPerformanceTable data={performance} />

      {/* Month list */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-50">
          <h3 className="font-semibold text-gray-900">Monthly Detail</h3>
          <p className="text-sm text-gray-600 mt-0.5">Tap any month to see everything that happened in it</p>
        </div>
        <div className="scroll-x">
          <table className="w-full min-w-[520px]">
            <thead>
              <tr className="border-b border-gray-100">
                {['Month', 'Jobs Completed', 'Revenue', 'Avg Job Value', ''].map(h => (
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
              {[...monthly].reverse().map(m => (
                <tr key={m.key} className="hover:bg-gray-50/70 transition-colors group">
                  <td className="pl-5 pr-4 py-3.5">
                    <Link href={`/dashboard/reports/${m.key}`} className="inline-flex items-center text-base font-semibold text-gray-900 hover:text-brand-700 min-h-[44px]">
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
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:underline whitespace-nowrap min-h-[44px]"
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
