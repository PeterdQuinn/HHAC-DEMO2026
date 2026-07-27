import TechniciansBoard from '@/components/technicians/TechniciansBoard'
import AddTechnicianButton from '@/components/forms/AddTechnicianButton'
import { getDispatchBoard } from '@/lib/queries/dispatch'
import {
  getTechnicians,
  getTechnicianJobHistory,
  getTechnicianPerformanceAllRanges,
} from '@/lib/queries/people'
import { operatingDayLabel } from '@/lib/operating-day'

export default async function TechniciansPage() {
  // The board is the shared source of truth: /dashboard/dispatch renders these
  // same jobs, so a status here and a lane there can't disagree.
  const [board, technicians, performance, history] = await Promise.all([
    getDispatchBoard(),
    getTechnicians(),
    getTechnicianPerformanceAllRanges(),
    getTechnicianJobHistory(),
  ])

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Your crew</h2>
          <p className="text-sm text-gray-600 mt-0.5">Who's working, what they're on, and how they're doing.</p>
        </div>
        <AddTechnicianButton />
      </div>

      <TechniciansBoard
        technicians={technicians}
        jobs={board.jobs}
        performance={performance}
        history={history}
        dayLabel={board.day.isToday ? 'Today' : operatingDayLabel(board.day.key)}
        isToday={board.day.isToday}
      />
    </div>
  )
}
