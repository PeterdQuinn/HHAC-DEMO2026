import { technicians } from '@/lib/data'
import { techStatusBadge } from '@/components/ui/Badge'
import { formatCurrency } from '@/lib/utils'
import { Phone, Star, Wrench } from 'lucide-react'

export default function TechniciansPage() {
  const active    = technicians.filter(t => t.status === 'on-job' || t.status === 'en-route')
  const available = technicians.filter(t => t.status === 'available')
  const offDuty   = technicians.filter(t => t.status === 'off-duty')

  const totalRevToday = technicians.reduce((a, t) => a + t.todayRevenue, 0)
  const totalJobsToday = technicians.reduce((a, t) => a + t.todayJobs, 0)

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Active Now',       value: `${active.length}`,         sub: 'on-job or en-route' },
          { label: 'Available',        value: `${available.length}`,       sub: 'ready to dispatch'  },
          { label: "Today's Jobs",     value: `${totalJobsToday}`,         sub: 'across all techs'   },
          { label: "Today's Revenue",  value: formatCurrency(totalRevToday), sub: 'total billed'     },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-2xl border border-gray-100 p-4">
            <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">{s.label}</p>
            <p className="text-2xl font-semibold text-gray-900 mt-1">{s.value}</p>
            <p className="text-xs text-gray-400 mt-0.5">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {technicians.map(tech => (
          <div
            key={tech.id}
            className="bg-white rounded-2xl border border-gray-100 p-5 hover:border-gray-200 hover:shadow-sm transition-all duration-200 cursor-pointer"
          >
            {/* Header */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div
                  className="w-11 h-11 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0 ring-2 ring-offset-2"
                  style={{ backgroundColor: tech.color }}
                >
                  {tech.initials}
                </div>
                <div>
                  <p className="font-semibold text-gray-900">{tech.name}</p>
                  <div className="flex items-center gap-1 mt-0.5">
                    <Star size={11} className="text-amber-400 fill-amber-400" />
                    <span className="text-xs text-gray-500">{tech.rating} · {tech.completedJobs.toLocaleString()} jobs</span>
                  </div>
                </div>
              </div>
              {techStatusBadge(tech.status)}
            </div>

            {/* Current job */}
            <div className="bg-gray-50 rounded-xl px-3.5 py-3 mb-4 min-h-[52px] flex items-center">
              {tech.currentJob ? (
                <p className="text-xs text-gray-600 leading-relaxed"><span className="font-medium text-gray-900">Current: </span>{tech.currentJob}</p>
              ) : (
                <p className="text-xs text-gray-400 italic">No active job assigned</p>
              )}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="text-center bg-gray-50 rounded-xl py-2.5">
                <p className="text-lg font-semibold text-gray-900">{tech.todayJobs}</p>
                <p className="text-[11px] text-gray-400">Jobs Today</p>
              </div>
              <div className="text-center bg-gray-50 rounded-xl py-2.5">
                <p className="text-lg font-semibold text-gray-900">{formatCurrency(tech.todayRevenue)}</p>
                <p className="text-[11px] text-gray-400">Revenue Today</p>
              </div>
            </div>

            {/* Specialties */}
            <div className="flex flex-wrap gap-1.5 mb-4">
              {tech.specialties.map(s => (
                <span key={s} className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-600 bg-gray-100 rounded-lg px-2 py-1">
                  <Wrench size={9} /> {s}
                </span>
              ))}
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-3 border-t border-gray-50">
              <a href={`tel:${tech.phone}`} className="flex-1 flex items-center justify-center gap-2 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 px-3 py-2 rounded-xl transition-colors">
                <Phone size={13} /> {tech.phone}
              </a>
              <button className="flex-1 text-xs font-semibold text-white bg-brand hover:bg-brand-600 px-3 py-2 rounded-xl transition-colors">
                Dispatch Job
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
