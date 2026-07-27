'use client'

import { useState } from 'react'
import Sidebar, { type SidebarQuickBooks } from '@/components/layout/Sidebar'
import Header from '@/components/layout/Header'
import type { WeatherNow } from '@/lib/integrations/weather'

interface Props {
  companyName: string
  quickbooks: SidebarQuickBooks
  counts: { customers: number; invoices: number; pricebookItems: number; syncedInvoices: number }
  /** Real conditions, read once in the layout and handed to the header. */
  weather: WeatherNow
  /** Today's date, already formatted in the company's timezone by the server. */
  todayLabel: string
  children: React.ReactNode
}

export default function DashboardShell({
  companyName,
  quickbooks,
  counts,
  weather,
  todayLabel,
  children,
}: Props) {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="flex h-screen overflow-hidden bg-[#F5F4F0]">
      <Sidebar
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        companyName={companyName}
        quickbooks={quickbooks}
        counts={counts}
      />
      <div className="flex flex-col flex-1 overflow-hidden min-w-0">
        <Header onMenuClick={() => setMobileOpen(true)} weather={weather} todayLabel={todayLabel} />
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">{children}</main>
      </div>
    </div>
  )
}
