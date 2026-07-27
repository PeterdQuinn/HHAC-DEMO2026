import DashboardShell from '@/components/layout/DashboardShell'
import { getCompany, companyToday } from '@/lib/tenant'
import { getQuickBooksState, getQuickBooksCounts } from '@/lib/queries/integrations'
import { getCurrentWeather } from '@/lib/integrations/weather'

// The dashboard is live data end to end — never serve it from a static cache.
export const dynamic = 'force-dynamic'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const company = await getCompany()
  const [quickbooks, counts, weather] = await Promise.all([
    getQuickBooksState(),
    getQuickBooksCounts(),
    getCurrentWeather(company.city, company.state),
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
      weather={weather}
      // Rendered here rather than in the header so the server and the browser
      // can't disagree about the date.
      todayLabel={companyToday()}
    >
      {children}
    </DashboardShell>
  )
}
