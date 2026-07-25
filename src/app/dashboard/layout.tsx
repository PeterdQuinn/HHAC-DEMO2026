import DashboardShell from '@/components/layout/DashboardShell'
import { getCompany } from '@/lib/tenant'
import { getQuickBooksState, getQuickBooksCounts } from '@/lib/queries/integrations'

// The dashboard is live data end to end — never serve it from a static cache.
export const dynamic = 'force-dynamic'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [company, quickbooks, counts] = await Promise.all([
    getCompany(),
    getQuickBooksState(),
    getQuickBooksCounts(),
  ])

  return (
    <DashboardShell
      companyName={company.name}
      quickbooks={{
        connected: quickbooks.connected,
        lastSyncedAt: quickbooks.lastSyncedAt?.toISOString() ?? null,
        accountName: quickbooks.accountName,
      }}
      counts={counts}
    >
      {children}
    </DashboardShell>
  )
}
