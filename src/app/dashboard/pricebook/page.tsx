import PricebookTable from '@/components/pricebook/PricebookTable'
import { QuickBooksGate, QuickBooksBanner } from '@/components/quickbooks/QuickBooksPanel'
import { formatCurrencyFull } from '@/lib/utils'
import { getPricebook } from '@/lib/queries/pricebook'
import { getQuickBooksState, getQuickBooksCounts } from '@/lib/queries/integrations'

export default async function PricebookPage() {
  const [qb, counts] = await Promise.all([getQuickBooksState(), getQuickBooksCounts()])

  if (!qb.connected) {
    return (
      <QuickBooksGate
        title="Connect QuickBooks to load your pricebook"
        description="Your service items and prices import from QuickBooks. The Bronze / Silver / Gold quote builder prices every proposal straight off this table."
        preview={counts}
      />
    )
  }

  const items = await getPricebook()
  const tiered = items.filter(i => i.tier)
  const avgMargin = items.length ? items.reduce((a, i) => a + i.marginPercent, 0) / items.length : 0
  const topPrice = items.reduce((a, i) => (i.unitPrice > a ? i.unitPrice : a), 0)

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
          { label: 'Active Items', value: items.length.toLocaleString() },
          { label: 'Used in Quotes', value: tiered.length.toLocaleString(), sub: 'Bronze / Silver / Gold options' },
          { label: 'Avg Margin', value: `${avgMargin.toFixed(0)}%` },
          { label: 'Most Expensive Item', value: formatCurrencyFull(topPrice) },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-2xl border border-gray-100 p-4">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{s.label}</p>
            <p className="text-2xl font-semibold text-gray-900 mt-1">{s.value}</p>
            {s.sub && <p className="text-xs text-gray-500 mt-0.5">{s.sub}</p>}
          </div>
        ))}
      </div>

      <PricebookTable items={items} />
    </div>
  )
}
