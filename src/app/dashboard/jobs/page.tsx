import Link from 'next/link'
import { Download } from 'lucide-react'
import JobsTable from '@/components/jobs/JobsTable'
import NewJobButton from '@/components/forms/NewJobButton'
import { getJobs, getJobCountsByScope, type JobScope } from '@/lib/queries/jobs'
import { getCustomers } from '@/lib/queries/people'
import { getDispatchBoard } from '@/lib/queries/dispatch'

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

  const [jobs, counts, customers, board] = await Promise.all([
    getJobs(scope),
    getJobCountsByScope(),
    getCustomers(),
    getDispatchBoard(),
  ])

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        {/* min-w-0 lets this shrink below its content on a phone; without it the
            row keeps its full width and pushes the whole page sideways. */}
        <div className="scroll-x min-w-0 max-w-full flex gap-1 bg-white border border-gray-100 rounded-xl p-1">
          {SCOPES.map(s => (
            <Link
              key={s.key}
              href={s.key === 'today' ? '/dashboard/jobs' : `/dashboard/jobs?scope=${s.key}`}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                scope === s.key ? 'bg-brand-600 text-white' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              {s.label}
              <span
                className={`text-xs px-1.5 py-0.5 rounded-full ${
                  scope === s.key ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-700'
                }`}
              >
                {counts[s.key]}
              </span>
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <button className="flex items-center gap-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 hover:border-gray-300 px-5 py-3 rounded-xl transition-colors">
            <Download size={14} /> Export
          </button>
          <NewJobButton
            customers={customers.map(c => ({ id: c.id, name: c.name }))}
            technicians={board.technicians.map(t => ({ id: t.id, name: t.name }))}
            // Default onto the day the board is showing, so a job booked during
            // a demo lands where the dispatcher is looking.
            defaultDate={board.day.key}
          />
        </div>
      </div>

      <JobsTable jobs={jobs} showDate={scope !== 'today'} />
    </div>
  )
}
