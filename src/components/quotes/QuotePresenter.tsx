'use client'

import { useState } from 'react'
import { Check, Printer, Star, ShieldCheck, ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { formatCurrencyFull } from '@/lib/utils'
import { formatDate } from '@/lib/format'
import type { BuiltQuote, TierKey } from '@/lib/queries/pricebook'

interface Props {
  quote: BuiltQuote
  job: {
    id: string
    number: string
    serviceType: string
    categoryName: string
    address: string | null
    notes: string | null
    scheduledAt: string
    customer: { name: string; phone: string | null; email: string | null; address: string | null }
    technician: { name: string; initials: string; color: string } | null
  }
  company: { name: string; phone: string | null; email: string | null; address: string | null; city: string | null; state: string | null }
  quoteNumber: string
  validUntil: string
}

const TIER_STYLES: Record<TierKey, { ring: string; chip: string; bar: string }> = {
  bronze: { ring: 'border-amber-200', chip: 'bg-amber-100 text-amber-800', bar: 'bg-amber-400' },
  silver: { ring: 'border-brand', chip: 'bg-brand text-white', bar: 'bg-brand' },
  gold: { ring: 'border-violet-300', chip: 'bg-violet-100 text-violet-800', bar: 'bg-violet-500' },
}

/**
 * The "kitchen table" close: three options side by side, priced from the
 * pricebook table, with the middle one anchored as the recommendation.
 */
export default function QuotePresenter({ quote, job, company, quoteNumber, validUntil }: Props) {
  const [selected, setSelected] = useState<TierKey>(quote.recommendedTier)

  return (
    <div className="space-y-6 animate-fade-in print:space-y-4">
      {/* Toolbar — screen only */}
      <div className="flex items-center justify-between gap-3 flex-wrap print:hidden">
        <Link
          href="/dashboard/jobs"
          className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft size={15} /> Back to Jobs
        </Link>
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 text-sm font-semibold text-white bg-gray-900 hover:bg-gray-800 px-4 py-2.5 rounded-xl transition-colors"
        >
          <Printer size={15} /> Print / Save PDF
        </button>
      </div>

      {/* Quote document */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden print:border-0 print:rounded-none">
        {/* Letterhead */}
        <div className="px-7 py-6 border-b border-gray-100 flex items-start justify-between gap-6 flex-wrap">
          <div>
            <p className="text-2xl font-semibold text-gray-900 leading-tight">{company.name}</p>
            <p className="text-sm text-gray-500 mt-1">
              {company.address}
              {company.city ? ` · ${company.city}, ${company.state}` : ''}
            </p>
            <p className="text-sm text-gray-500">
              {company.phone} · {company.email}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-brand">Proposal</p>
            <p className="text-lg font-semibold text-gray-900 mt-0.5 font-mono">{quoteNumber}</p>
            <p className="text-xs text-gray-400 mt-1">Prepared {formatDate(new Date().toISOString())}</p>
            <p className="text-xs text-gray-400">Valid through {formatDate(validUntil)}</p>
          </div>
        </div>

        {/* Customer + job */}
        <div className="px-7 py-5 grid grid-cols-1 sm:grid-cols-3 gap-6 border-b border-gray-100 bg-gray-50/60">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400 mb-1.5">Prepared for</p>
            <p className="text-sm font-semibold text-gray-900">{job.customer.name}</p>
            <p className="text-xs text-gray-500 mt-0.5">{job.customer.address ?? job.address}</p>
            <p className="text-xs text-gray-500">{job.customer.phone}</p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400 mb-1.5">Scope of work</p>
            <p className="text-sm font-semibold text-gray-900">{job.serviceType}</p>
            <p className="text-xs text-gray-500 mt-0.5">
              {job.categoryName} · Job {job.number}
            </p>
            {job.notes && <p className="text-xs text-gray-500 mt-0.5">{job.notes}</p>}
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400 mb-1.5">Your technician</p>
            {job.technician ? (
              <div className="flex items-center gap-2.5">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                  style={{ backgroundColor: job.technician.color }}
                >
                  {job.technician.initials}
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">{job.technician.name}</p>
                  <p className="text-xs text-gray-500">Licensed & insured</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-400">To be assigned</p>
            )}
          </div>
        </div>

        {/* Tier cards */}
        <div className="px-7 py-7">
          <div className="text-center mb-6">
            <h2 className="text-xl font-semibold text-gray-900">Choose the option that fits your home</h2>
            <p className="text-sm text-gray-500 mt-1">
              Every option is installed by our own crew and backed in writing.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {quote.tiers.map(tier => {
              const isSelected = selected === tier.key
              const isRecommended = tier.key === quote.recommendedTier
              const styles = TIER_STYLES[tier.key]

              return (
                <button
                  key={tier.key}
                  type="button"
                  onClick={() => setSelected(tier.key)}
                  className={cn(
                    'relative text-left rounded-2xl border-2 transition-all duration-200 overflow-hidden flex flex-col print:break-inside-avoid',
                    isSelected ? `${styles.ring} shadow-md` : 'border-gray-150 hover:border-gray-300',
                    isSelected && tier.key === 'silver' && 'ring-2 ring-brand/20',
                  )}
                  style={{ borderColor: isSelected ? undefined : '#E9E8E4' }}
                >
                  <div className={cn('h-1.5 w-full', isSelected ? styles.bar : 'bg-gray-100')} />

                  {isRecommended && (
                    <div className="absolute top-3 right-3 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-brand text-white px-2 py-1 rounded-full">
                      <Star size={9} fill="white" /> Most popular
                    </div>
                  )}

                  <div className="px-5 pt-5 pb-4">
                    <span className={cn('inline-block text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full', styles.chip)}>
                      {tier.tagline}
                    </span>
                    <h3 className="text-lg font-semibold text-gray-900 mt-2.5">{tier.name}</h3>
                    <p className="text-xs text-gray-500 mt-1 leading-relaxed min-h-[48px]">{tier.blurb}</p>
                  </div>

                  <div className="px-5 pb-4">
                    <p className="text-3xl font-semibold text-gray-900 leading-none">
                      {formatCurrencyFull(tier.total)}
                    </p>
                    <p className="text-xs text-gray-400 mt-1.5">
                      or about <span className="font-semibold text-gray-600">${tier.monthly}/mo</span> financed over 60 months
                    </p>
                  </div>

                  <div className="px-5 pb-4 space-y-1.5">
                    {tier.highlights.map(h => (
                      <div key={h} className="flex items-start gap-2">
                        <Check size={13} className="text-emerald-500 mt-0.5 flex-shrink-0" />
                        <span className="text-xs text-gray-600">{h}</span>
                      </div>
                    ))}
                    <div className="flex items-start gap-2 pt-1">
                      <ShieldCheck size={13} className="text-emerald-500 mt-0.5 flex-shrink-0" />
                      <span className="text-xs font-medium text-gray-700">{tier.warranty}</span>
                    </div>
                  </div>

                  {/* Line items */}
                  <div className="mt-auto border-t border-gray-100 px-5 py-4 bg-gray-50/60">
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400 mb-2">
                      What&apos;s included
                    </p>
                    <div className="space-y-1.5">
                      {tier.lines.map(line => (
                        <div key={line.id} className="flex items-start justify-between gap-3">
                          <span className="text-xs text-gray-600 leading-snug">{line.name}</span>
                          <span className="text-xs font-medium text-gray-900 whitespace-nowrap">
                            {line.unitPrice === 0 ? 'Included' : formatCurrencyFull(line.unitPrice)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-3 pt-3 border-t border-gray-200 space-y-1">
                      <div className="flex justify-between text-xs text-gray-500">
                        <span>Subtotal</span>
                        <span>{formatCurrencyFull(tier.subtotal)}</span>
                      </div>
                      <div className="flex justify-between text-xs text-gray-500">
                        <span>Tax ({(quote.taxRate * 100).toFixed(1)}%)</span>
                        <span>{formatCurrencyFull(tier.tax)}</span>
                      </div>
                      <div className="flex justify-between text-sm font-semibold text-gray-900 pt-1">
                        <span>Total</span>
                        <span>{formatCurrencyFull(tier.total)}</span>
                      </div>
                    </div>
                  </div>

                  <div
                    className={cn(
                      'px-5 py-3 text-center text-xs font-semibold transition-colors',
                      isSelected ? 'bg-gray-900 text-white' : 'bg-white text-gray-400',
                    )}
                  >
                    {isSelected ? '✓ Selected' : 'Select this option'}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Signature block */}
        <div className="px-7 py-6 border-t border-gray-100 bg-gray-50/60 print:break-inside-avoid">
          <div className="flex items-end justify-between gap-8 flex-wrap">
            <div className="flex-1 min-w-[240px]">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400 mb-2">
                Approval
              </p>
              <div className="border-b border-gray-300 h-9" />
              <p className="text-xs text-gray-400 mt-1.5">Customer signature &amp; date</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400">
                Selected option
              </p>
              <p className="text-lg font-semibold text-gray-900 mt-0.5 capitalize">{selected}</p>
              <p className="text-3xl font-semibold text-brand leading-none mt-1">
                {formatCurrencyFull(quote.tiers.find(t => t.key === selected)?.total ?? 0)}
              </p>
            </div>
          </div>
          <p className="text-[11px] text-gray-400 mt-5 leading-relaxed">
            Pricing is drawn live from the {company.name} pricebook and holds through{' '}
            {formatDate(validUntil)}. Permits and code-required upgrades, if any, are quoted separately.
          </p>
        </div>
      </div>
    </div>
  )
}
