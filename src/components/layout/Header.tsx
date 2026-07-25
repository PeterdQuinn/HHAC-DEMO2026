'use client'

import { Menu, Bell, Search, Sun } from 'lucide-react'
import { usePathname } from 'next/navigation'

const titles: Record<string, string> = {
  '/dashboard': 'Overview',
  '/dashboard/jobs': 'Jobs',
  '/dashboard/dispatch': 'Dispatch Board',
  '/dashboard/technicians': 'Technicians',
  '/dashboard/customers': 'Customers',
  '/dashboard/invoices': 'Invoices',
  '/dashboard/pricebook': 'Pricebook',
  '/dashboard/reports': 'Reports',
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
}

export default function Header({ onMenuClick }: HeaderProps) {
  const pathname = usePathname()
  const title = titleFor(pathname)
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

  return (
    <header className="h-16 bg-white border-b border-gray-100 px-4 lg:px-6 flex items-center gap-4 flex-shrink-0 sticky top-0 z-30 print:hidden">
      <button
        onClick={onMenuClick}
        className="lg:hidden p-2 -ml-1 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors"
        aria-label="Open menu"
      >
        <Menu size={20} />
      </button>

      <div className="flex-1">
        <h1 className="text-lg font-semibold text-gray-900">{title}</h1>
        <p className="text-xs text-gray-400 hidden sm:block">{today}</p>
      </div>

      <div className="hidden md:flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 w-60">
        <Search size={14} className="text-gray-400" />
        <input
          type="text"
          placeholder="Search..."
          className="bg-transparent text-sm text-gray-700 placeholder-gray-400 outline-none w-full"
        />
      </div>

      <div className="hidden sm:flex items-center gap-1.5 text-xs text-amber-600 bg-amber-50 border border-amber-100 rounded-lg px-2.5 py-1.5 font-medium">
        <Sun size={13} />
        108°F Phoenix
      </div>

      <button className="relative p-2 rounded-xl text-gray-500 hover:bg-gray-100 transition-colors">
        <Bell size={18} />
        <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-brand rounded-full" />
      </button>

      <div className="w-9 h-9 rounded-full bg-brand text-white flex items-center justify-center text-sm font-semibold flex-shrink-0 cursor-pointer select-none">
        FS
      </div>
    </header>
  )
}
