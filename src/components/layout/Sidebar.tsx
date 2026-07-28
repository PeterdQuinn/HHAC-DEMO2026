'use client'

import { useTransition } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Briefcase, Users, FileText, BarChart3,
  HardHat, X, CheckCircle2, Zap, BookOpen, AlertCircle, RotateCcw, Loader2, Radio, Sprout, Workflow,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { relativeTime } from '@/lib/format'
import { resetDemo } from '@/app/actions/demo'

const navItems = [
  { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Jobs', href: '/dashboard/jobs', icon: Briefcase },
  { label: 'Dispatch', href: '/dashboard/dispatch', icon: Radio },
  { label: 'Technicians', href: '/dashboard/technicians', icon: HardHat },
  { label: 'Customers', href: '/dashboard/customers', icon: Users },
  { label: 'Invoices', href: '/dashboard/invoices', icon: FileText },
  { label: 'Pricebook', href: '/dashboard/pricebook', icon: BookOpen },
  { label: 'Reports', href: '/dashboard/reports', icon: BarChart3 },
  { label: 'Automations', href: '/dashboard/automations', icon: Workflow },
  { label: 'Grows With You', href: '/dashboard/grows-with-you', icon: Sprout },
]

export interface SidebarQuickBooks {
  connected: boolean
  lastSyncedAt: string | null
  accountName: string | null
}

interface SidebarProps {
  mobileOpen: boolean
  onClose: () => void
  companyName: string
  quickbooks: SidebarQuickBooks
  counts: { customers: number; invoices: number; pricebookItems: number; syncedInvoices: number }
}

export default function Sidebar({ mobileOpen, onClose, companyName, quickbooks, counts }: SidebarProps) {
  const pathname = usePathname()
  const [pending, startTransition] = useTransition()

  // Two words on the bold line, the remainder underneath — reads correctly for
  // "Full Stack / Services LLC" and "Desert Air / Mechanical LLC" alike.
  const nameParts = companyName.split(' ')
  const primary = nameParts.slice(0, 2).join(' ')
  const secondary = nameParts.slice(2).join(' ') || 'HVAC Services'

  const syncRate = counts.invoices > 0 ? Math.round((counts.syncedInvoices / counts.invoices) * 100) : 0

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-5 pt-6 pb-5 border-b border-sidebar-border">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center flex-shrink-0">
            <Zap size={16} className="text-white" fill="white" />
          </div>
          <div className="min-w-0">
            <p className="text-white text-sm font-semibold leading-tight truncate">{primary}</p>
            <p className="text-sidebar-muted text-xs leading-tight uppercase tracking-wider truncate">
              {secondary}
            </p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        <p className="text-xs uppercase tracking-widest text-sidebar-muted px-3 mb-2 font-medium">Main Menu</p>
        {navItems.map(({ label, href, icon: Icon }) => {
          const active = href === '/dashboard' ? pathname === href : pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              onClick={onClose}
              className={cn(
                'flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-150 group',
                active ? 'bg-sidebar-active text-white' : 'text-sidebar-text hover:bg-sidebar-hover hover:text-white',
              )}
            >
              <Icon
                size={17}
                className={cn(
                  'flex-shrink-0 transition-colors',
                  active ? 'text-brand' : 'text-sidebar-muted group-hover:text-white',
                )}
              />
              {label}
              {active && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-brand-600" />}
            </Link>
          )
        })}
      </nav>

      {/* QuickBooks status — mirrors the integrations table */}
      <div className="px-4 pb-4">
        {quickbooks.connected ? (
          <div className="bg-sidebar-active rounded-xl p-3.5 border border-sidebar-border">
            <div className="flex items-center gap-2 mb-1.5">
              <CheckCircle2 size={14} className="text-emerald-400" />
              <p className="text-white text-xs font-semibold">QuickBooks Connected</p>
            </div>
            <p className="text-sidebar-muted text-xs leading-relaxed">
              Last synced {relativeTime(quickbooks.lastSyncedAt)} — {counts.syncedInvoices} of {counts.invoices} invoices
            </p>
            <div className="mt-2.5 h-1 bg-sidebar-border rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${syncRate}%` }} />
            </div>
            <p className="text-xs text-sidebar-muted mt-1">{syncRate}% sync rate</p>
          </div>
        ) : (
          <div className="bg-sidebar-active rounded-xl p-3.5 border border-sidebar-border">
            <div className="flex items-center gap-2 mb-1.5">
              <AlertCircle size={14} className="text-amber-400" />
              <p className="text-white text-xs font-semibold">QuickBooks Not Connected</p>
            </div>
            <p className="text-sidebar-muted text-xs leading-relaxed">
              Connect to import customers, invoices and your pricebook.
            </p>
            <Link
              href="/dashboard/invoices"
              onClick={onClose}
              className="mt-2.5 flex items-center justify-center text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-lg py-2.5 min-h-[44px] transition-colors"
            >
              Connect QuickBooks
            </Link>
          </div>
        )}
      </div>

      {/* Demo reset — so the walkthrough can be run again for the next prospect */}
      <div className="px-4 pb-6">
        <button
          onClick={() => startTransition(async () => { await resetDemo() })}
          disabled={pending}
          className="w-full flex items-center justify-center gap-2 text-xs font-medium text-sidebar-text hover:text-white border border-sidebar-border hover:bg-sidebar-hover rounded-lg py-2 transition-colors disabled:opacity-50"
        >
          {pending ? <Loader2 size={12} className="animate-spin" /> : <RotateCcw size={12} />}
          {pending ? 'Resetting…' : 'Reset demo state'}
        </button>
      </div>
    </div>
  )

  return (
    <>
      <aside className="hidden lg:flex flex-col w-64 flex-shrink-0 bg-sidebar-bg h-screen sticky top-0 print:hidden">
        <SidebarContent />
      </aside>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex print:hidden">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
          <aside className="relative z-10 flex flex-col w-72 bg-sidebar-bg h-full shadow-2xl">
            <button
              onClick={onClose}
              aria-label="Close menu"
              className="absolute top-2 right-2 flex items-center justify-center w-11 h-11 rounded-lg text-sidebar-text hover:text-white hover:bg-sidebar-hover transition-colors"
            >
              <X size={20} />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}
    </>
  )
}
