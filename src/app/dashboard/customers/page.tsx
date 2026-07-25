import CustomersTable from '@/components/customers/CustomersTable'
import { QuickBooksGate, QuickBooksBanner } from '@/components/quickbooks/QuickBooksPanel'
import { formatCurrency } from '@/lib/utils'
import { getCustomers, getCustomerStats } from '@/lib/queries/people'
import { getQuickBooksState, getQuickBooksCounts } from '@/lib/queries/integrations'

export default async function CustomersPage() {
  const [qb, counts] = await Promise.all([getQuickBooksState(), getQuickBooksCounts()])

  if (!qb.connected) {
    return (
      <QuickBooksGate
        title="Connect QuickBooks to load your customers"
        description="Your customer list, invoices and pricebook live in QuickBooks. Connect once and they sync into the dashboard automatically."
        preview={counts}
      />
    )
  }

  const [customers, stats] = await Promise.all([getCustomers(), getCustomerStats()])

  return (
    <div className="space-y-5 animate-fade-in">
      <QuickBooksBanner
        lastSyncedAt={qb.lastSyncedAt?.toISOString() ?? null}
        syncedInvoices={counts.syncedInvoices}
        totalInvoices={counts.invoices}
        accountName={qb.accountName}
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Customers', value: stats.count.toLocaleString() },
          { label: 'Members', value: stats.members.toLocaleString() },
          { label: 'Avg Jobs / Customer', value: stats.avgJobs.toFixed(1) },
          { label: 'Lifetime Revenue', value: formatCurrency(stats.totalRevenue) },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-2xl border border-gray-100 p-4">
            <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">{s.label}</p>
            <p className="text-2xl font-semibold text-gray-900 mt-1">{s.value}</p>
          </div>
        ))}
      </div>

      <CustomersTable customers={customers} />
    </div>
  )
}
