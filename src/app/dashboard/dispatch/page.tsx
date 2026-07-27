import { CalendarClock } from 'lucide-react'
import DispatchBoard from '@/components/dispatch/DispatchBoard'
import { getDispatchBoard } from '@/lib/queries/dispatch'
import { operatingDayLabel } from '@/lib/operating-day'

export default async function DispatchPage() {
  const { jobs, technicians, day } = await getDispatchBoard()

  return (
    <div className="space-y-5 animate-fade-in">
      {!day.isToday && (
        <p className="inline-flex items-center gap-2 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          <CalendarClock size={14} />
          Nothing is scheduled today — showing the most recent working day, {operatingDayLabel(day.key)}.
        </p>
      )}
      <DispatchBoard jobs={jobs} technicians={technicians} />
    </div>
  )
}
