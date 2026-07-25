import { DollarSign, Briefcase, HardHat, FileText, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import StatCard from '@/components/ui/StatCard'
import RevenueChart from '@/components/charts/RevenueChart'
import JobStatusPie from '@/components/charts/JobStatusPie'
import MissedCallTile from '@/components/demo/MissedCallTile'
import { jobStatusBadge, techStatusBadge } from '@/components/ui/Badge'
import { formatCurrency } from '@/lib/utils'
import { getOverviewStats, getWeeklyRevenue, getJobTypeMix } from '@/lib/queries/dashboard'
import { getJobs } from '@/lib/queries/jobs'
import { getTechnicians } from '@/lib/queries/people'
import { getMissedCallSummary } from '@/lib/queries/missed-calls'

export default async function OverviewPage() {
  const [stats, weekly, mix, todayJobs, technicians, missedCalls] = await Promise.all([
    getOverviewStats(),
    getWeeklyRevenue(),
    getJobTypeMix(),
    getJobs('today'),
    getTechnicians(),
    getMissedCallSummary(),
  ])

  const revenueDelta = stats.revenueChangePercent
  const jobsDelta = stats.jobsToday - stats.jobsYesterday

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Alert Banner */}
      <div className="bg-brand text-white rounded-2xl px-5 py-4 flex items-center justify-between flex-wrap gap-3">
        <div>
          <p className="font-semibold text-sm">🌡️ Heat Advisory — Phoenix, AZ: 108°F Today</p>
          <p className="text-brand-100 text-xs mt-0.5">
            Dispatch is prioritizing emergency AC calls. {stats.emergencyJobsQueued} emergency{' '}
            {stats.emergencyJobsQueued === 1 ? 'job' : 'jobs'} in queue.
          </p>
        </div>
        <Link
          href="/dashboard/jobs"
          className="text-xs font-semibold bg-white/20 hover:bg-white/30 transition-colors px-4 py-2 rounded-xl whitespace-nowrap"
        >
          View Jobs →
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Today's Revenue"
          value={formatCurrency(stats.todayRevenue)}
          change={`${revenueDelta >= 0 ? '+' : ''}${revenueDelta.toFixed(0)}% vs yesterday`}
          changeDir={revenueDelta >= 0 ? 'up' : 'down'}
          icon={DollarSign}
          iconBg="bg-brand-50"
          iconColor="text-brand"
          delay={0}
        />
        <StatCard
          title="Jobs Today"
          value={`${stats.jobsToday}`}
          change={`${jobsDelta >= 0 ? '+' : ''}${jobsDelta} vs yesterday`}
          changeDir={jobsDelta >= 0 ? 'up' : 'down'}
          icon={Briefcase}
          iconBg="bg-blue-50"
          iconColor="text-blue-600"
          delay={50}
        />
        <StatCard
          title="Active Techs"
          value={`${stats.activeTechs} / ${stats.totalTechs}`}
          change="on-job or en-route"
          changeDir="up"
          icon={HardHat}
          iconBg="bg-emerald-50"
          iconColor="text-emerald-600"
          delay={100}
        />
        <StatCard
          title="Invoices Pending"
          value={`${stats.openInvoiceCount}`}
          change={`${formatCurrency(stats.outstandingAmount)} outstanding`}
          changeDir="down"
          icon={FileText}
          iconBg="bg-violet-50"
          iconColor="text-violet-600"
          delay={150}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2">
          <RevenueChart data={weekly.days} total={weekly.total} />
        </div>
        <div>
          <JobStatusPie data={mix} />
        </div>
      </div>

      {/* Jobs + Missed Calls */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
            <h3 className="font-semibold text-gray-900">Today&apos;s Jobs</h3>
            <Link
              href="/dashboard/jobs"
              className="text-xs text-brand font-medium hover:underline flex items-center gap-1"
            >
              View all <ArrowRight size={12} />
            </Link>
          </div>
          <div className="divide-y divide-gray-50">
            {todayJobs.length === 0 && (
              <p className="px-5 py-10 text-center text-sm text-gray-400">No jobs scheduled today</p>
            )}
            {todayJobs.slice(0, 8).map(job => (
              <div key={job.id} className="px-5 py-3.5 flex items-center gap-3 hover:bg-gray-50/50 transition-colors">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-gray-400">{job.number}</span>
                    <span className="text-sm font-medium text-gray-900 truncate">{job.customer}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-gray-400">{job.serviceType}</span>
                    <span className="text-gray-200">•</span>
                    <span className="text-xs text-gray-400">{job.tech ?? 'Unassigned'}</span>
                    <span className="text-gray-200">•</span>
                    <span className="text-xs text-gray-400">{job.timeLabel}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  {jobStatusBadge(job.status)}
                  <span className="text-sm font-semibold text-gray-900 w-14 text-right">
                    {job.amount ? formatCurrency(job.amount) : '—'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <MissedCallTile
          queued={missedCalls.queued}
          converted={missedCalls.converted}
          recent={missedCalls.recent}
        />
      </div>

      {/* Technicians */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
          <h3 className="font-semibold text-gray-900">Technicians</h3>
          <Link
            href="/dashboard/technicians"
            className="text-xs text-brand font-medium hover:underline flex items-center gap-1"
          >
            View all <ArrowRight size={12} />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 divide-gray-50">
          {technicians.map(tech => (
            <div key={tech.id} className="px-5 py-3.5 flex items-center gap-3 hover:bg-gray-50/50 transition-colors border-b border-gray-50">
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                style={{ backgroundColor: tech.color }}
              >
                {tech.initials}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900">{tech.name}</p>
                <p className="text-xs text-gray-400 truncate mt-0.5">{tech.currentJob ?? 'No active job'}</p>
              </div>
              <div className="flex flex-col items-end gap-1 flex-shrink-0">
                {techStatusBadge(tech.status)}
                <span className="text-xs text-gray-400">{tech.todayJobs} jobs today</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
