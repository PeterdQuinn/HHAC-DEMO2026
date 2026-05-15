'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Briefcase, Users, FileText, BarChart3,
  HardHat, X, CheckCircle2, Zap
} from 'lucide-react'
import { cn } from '@/lib/utils'

const navItems = [
  { label: 'Overview',      href: '/dashboard',             icon: LayoutDashboard },
  { label: 'Jobs',          href: '/dashboard/jobs',        icon: Briefcase        },
  { label: 'Technicians',   href: '/dashboard/technicians', icon: HardHat          },
  { label: 'Customers',     href: '/dashboard/customers',   icon: Users            },
  { label: 'Invoices',      href: '/dashboard/invoices',    icon: FileText         },
  { label: 'Reports',       href: '/dashboard/reports',     icon: BarChart3        },
]

interface SidebarProps {
  mobileOpen: boolean
  onClose: () => void
}

export default function Sidebar({ mobileOpen, onClose }: SidebarProps) {
  const pathname = usePathname()

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-5 pt-6 pb-5 border-b border-sidebar-border">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-brand flex items-center justify-center flex-shrink-0">
            <Zap size={16} className="text-white" fill="white" />
          </div>
          <div>
            <p className="text-white text-sm font-semibold leading-tight">Full Stack</p>
            <p className="text-sidebar-muted text-[10px] leading-tight uppercase tracking-wider">Services LLC</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        <p className="text-[10px] uppercase tracking-widest text-sidebar-muted px-3 mb-2 font-medium">Main Menu</p>
        {navItems.map(({ label, href, icon: Icon }) => {
          const active = href === '/dashboard' ? pathname === href : pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              onClick={onClose}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 group',
                active
                  ? 'bg-sidebar-active text-white'
                  : 'text-sidebar-text hover:bg-sidebar-hover hover:text-white'
              )}
            >
              <Icon
                size={17}
                className={cn(
                  'flex-shrink-0 transition-colors',
                  active ? 'text-brand' : 'text-sidebar-muted group-hover:text-white'
                )}
              />
              {label}
              {active && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-brand" />}
            </Link>
          )
        })}
      </nav>

      {/* QB Sync Status */}
      <div className="px-4 pb-6">
        <div className="bg-sidebar-active rounded-xl p-3.5 border border-sidebar-border">
          <div className="flex items-center gap-2 mb-1.5">
            <CheckCircle2 size={14} className="text-emerald-400" />
            <p className="text-white text-xs font-semibold">QuickBooks Live</p>
          </div>
          <p className="text-sidebar-muted text-[11px] leading-relaxed">Last synced 3 min ago — 12 invoices up to date</p>
          <div className="mt-2.5 h-1 bg-sidebar-border rounded-full overflow-hidden">
            <div className="h-full w-[92%] bg-emerald-500 rounded-full" />
          </div>
          <p className="text-[10px] text-sidebar-muted mt-1">92% sync rate this month</p>
        </div>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-64 flex-shrink-0 bg-sidebar-bg h-screen sticky top-0">
        <SidebarContent />
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
          <aside className="relative z-10 flex flex-col w-72 bg-sidebar-bg h-full shadow-2xl">
            <button
              onClick={onClose}
              className="absolute top-4 right-4 text-sidebar-text hover:text-white p-1"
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
