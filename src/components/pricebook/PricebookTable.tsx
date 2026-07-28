'use client'

import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { formatCurrencyFull } from '@/lib/utils'
import type { PricebookRow } from '@/lib/queries/pricebook'

const TIER_CHIP: Record<string, string> = {
  bronze: 'bg-amber-100 text-amber-800 border-amber-200',
  silver: 'bg-gray-100 text-gray-700 border-gray-200',
  gold: 'bg-violet-100 text-violet-800 border-violet-200',
}

export default function PricebookTable({ items }: { items: PricebookRow[] }) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<string>('all')

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(items.map(i => i.categoryName)))],
    [items],
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return items.filter(i => {
      if (category !== 'all' && i.categoryName !== category) return false
      if (!q) return true
      return i.name.toLowerCase().includes(q) || i.code.toLowerCase().includes(q)
    })
  }, [items, search, category])

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3 py-2.5 w-full sm:w-72">
          <Search size={15} className="text-gray-500 flex-shrink-0" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search items or codes…"
            className="text-sm outline-none w-full text-gray-700 placeholder-gray-500"
          />
        </div>
        {/* min-w-0 so the category row scrolls in place instead of widening the page. */}
        <div className="scroll-x min-w-0 max-w-full flex gap-1 bg-white border border-gray-100 rounded-xl p-1">
          {categories.map(c => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                category === c ? 'bg-gray-900 text-white' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              {c === 'all' ? 'All' : c}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="scroll-x">
          <table className="w-full min-w-[820px]">
            <thead>
              <tr className="border-b border-gray-100">
                {['Code', 'Item', 'Category', 'Tier', 'Cost', 'Price', 'Margin'].map(h => (
                  <th
                    key={h}
                    className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider first:pl-5 last:pr-5"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-14 text-center text-gray-600 text-base">
                    No items match. Clear the search box or choose “All” above.
                  </td>
                </tr>
              )}
              {filtered.map(item => (
                <tr key={item.id} className="hover:bg-gray-50/70 transition-colors">
                  <td className="pl-5 pr-4 py-3.5 text-xs font-mono text-gray-500">{item.code}</td>
                  <td className="px-4 py-3.5">
                    <p className="text-sm font-medium text-gray-900">{item.name}</p>
                    {item.description && (
                      <p className="text-xs text-gray-500 mt-0.5 max-w-[320px]">{item.description}</p>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-sm text-gray-600">{item.categoryName}</td>
                  <td className="px-4 py-3.5">
                    {item.tier ? (
                      <span
                        className={`inline-block text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border capitalize ${
                          TIER_CHIP[item.tier] ?? TIER_CHIP.silver
                        }`}
                      >
                        {item.tier}
                      </span>
                    ) : (
                      <span className="text-xs text-gray-500">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-sm text-gray-500">{formatCurrencyFull(item.unitCost)}</td>
                  <td className="px-4 py-3.5 text-sm font-semibold text-gray-900">
                    {formatCurrencyFull(item.unitPrice)}
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="text-sm font-medium text-emerald-700">
                      {formatCurrencyFull(item.margin)}
                    </span>
                    <span className="text-xs text-gray-500 ml-1.5">{item.marginPercent.toFixed(0)}%</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-5 py-3 border-t border-gray-50">
          <p className="text-xs text-gray-500">
            {filtered.length} of {items.length} items
          </p>
        </div>
      </div>
    </div>
  )
}
