'use client'

import { Menu, Bell, Search, Sun, Thermometer } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import type { WeatherNow } from '@/lib/integrations/weather'

const titles: Record<string, string> = {
  '/dashboard': 'Overview',
  '/dashboard/jobs': 'Jobs',
  '/dashboard/dispatch': 'Dispatch Board',
  '/dashboard/technicians': 'Technicians',
  '/dashboard/customers': 'Customers',
  '/dashboard/invoices': 'Invoices',
  '/dashboard/pricebook': 'Pricebook',
  '/dashboard/reports': 'Reports',
  '/dashboard/automations': 'Automations',
  '/dashboard/grows-with-you': 'Grows With You',
}

function titleFor(pathname: string): string {
  if (titles[pathname]) return titles[pathname]
  if (pathname.startsWith('/dashboard/reports/')) return 'Monthly Report'
  if (pathname.includes('/quote')) return 'Quote Presenter'
  if (pathname.startsWith('/dashboard/jobs')) return 'Jobs'
  return 'Dashboard'
}

interface HeaderProps {
  onMenuClick: () => void
  weather: WeatherNow
  /**
   * Formatted by the server in the company's timezone. Computing it here with
   * `new Date()` made a UTC server and a Phoenix browser render different days,
   * which threw out the server HTML and re-rendered the whole page.
   */
  todayLabel: string
}

/** Says where the number came from, so nobody has to guess on a mild day. */
function weatherTitle(weather: WeatherNow): string {
  if (!weather.isLive) return `Live weather unavailable — showing a typical reading for ${weather.place}`
  const observed = weather.observedAt
    ? new Date(weather.observedAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    : null
  return `Current conditions in ${weather.place}${observed ? `, as of ${observed}` : ''} — source: Open-Meteo`
}

export default function Header({ onMenuClick, weather, todayLabel }: HeaderProps) {
  const pathname = usePathname()
  const title = titleFor(pathname)

  return (
    <header className="h-16 bg-white border-b border-gray-100 px-4 lg:px-6 flex items-center gap-4 flex-shrink-0 sticky top-0 z-30 print:hidden">
      <button
        onClick={onMenuClick}
        className="lg:hidden flex items-center justify-center min-w-[44px] p-2 -ml-1 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors"
        aria-label="Open menu"
      >
        <Menu size={20} />
      </button>

      <div className="flex-1">
        <h1 className="text-lg font-semibold text-gray-900">{title}</h1>
        <p className="text-xs text-gray-500 hidden sm:block">{todayLabel}</p>
      </div>

      <div className="hidden md:flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 w-60">
        <Search size={14} className="text-gray-500" />
        <input
          type="text"
          placeholder="Search..."
          className="bg-transparent text-sm text-gray-700 placeholder-gray-500 outline-none w-full min-h-[44px]"
        />
      </div>

      <div
        title={weatherTitle(weather)}
        className={cn(
          'hidden sm:flex items-center gap-1.5 text-xs rounded-lg px-2.5 py-1.5 font-medium border',
          weather.heatAdvisory
            ? 'text-amber-700 bg-amber-50 border-amber-100'
            : 'text-gray-600 bg-gray-50 border-gray-200',
        )}
      >
        {weather.heatAdvisory ? <Sun size={13} /> : <Thermometer size={13} />}
        {weather.temperatureF}°F {weather.city}
      </div>

      <button className="flex items-center justify-center min-w-[44px] p-2 rounded-xl text-gray-500 hover:bg-gray-100 transition-colors">
        {/* The dot hangs off the bell, not off the (wider) tap target. */}
        <span className="relative flex">
          <Bell size={18} />
          <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-brand-600 rounded-full" />
        </span>
      </button>

      <div className="w-9 h-9 rounded-full bg-brand-600 text-white flex items-center justify-center text-sm font-semibold flex-shrink-0 cursor-pointer select-none">
        FS
      </div>
    </header>
  )
}
