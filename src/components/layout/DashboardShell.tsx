'use client'

import { useState } from 'react'
import Sidebar, { type SidebarQuickBooks } from '@/components/layout/Sidebar'
import Header from '@/components/layout/Header'

interface Props {
  companyName: string
  quickbooks: SidebarQuickBooks
  counts: { customers: number; invoices: number; pricebookItems: number; syncedInvoices: number }
  children: React.ReactNode
}

export default function DashboardShell({ companyName, quickbooks, counts, children }: Props) {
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
        <Header onMenuClick={() => setMobileOpen(true)} />
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">{children}</main>
      </div>
    </div>
  )
}
