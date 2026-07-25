import Link from 'next/link'
import { Download, Plus } from 'lucide-react'
import JobsTable from '@/components/jobs/JobsTable'
import { getJobs, getJobCountsByScope, type JobScope } from '@/lib/queries/jobs'

const SCOPES: { key: JobScope; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'month', label: 'Last 30 days' },
  { key: 'all', label: 'All jobs' },
]

export default async function JobsPage({
  searchParams,
}: {
  searchParams: { scope?: string }
}) {
  const scope: JobScope =
    searchParams.scope === 'month' || searchParams.scope === 'all' ? searchParams.scope : 'today'

  const [jobs, counts] = await Promise.all([getJobs(scope), getJobCountsByScope()])

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex gap-1 bg-white border border-gray-100 rounded-xl p-1 overflow-x-auto">
          {SCOPES.map(s => (
            <Link
              key={s.key}
              href={s.key === 'today' ? '/dashboard/jobs' : `/dashboard/jobs?scope=${s.key}`}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                scope === s.key ? 'bg-brand text-white' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              {s.label}
              <span
                className={`text-xs px-1.5 py-0.5 rounded-full ${
                  scope === s.key ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'
                }`}
              >
                {counts[s.key]}
              </span>
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <button className="flex items-center gap-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 hover:border-gray-300 px-4 py-2.5 rounded-xl transition-colors">
            <Download size={14} /> Export
          </button>
          <button className="flex items-center gap-2 text-sm font-semibold text-white bg-brand hover:bg-brand-600 px-4 py-2.5 rounded-xl transition-colors">
            <Plus size={14} /> New Job
          </button>
        </div>
      </div>

      <JobsTable jobs={jobs} showDate={scope !== 'today'} />
    </div>
  )
}
