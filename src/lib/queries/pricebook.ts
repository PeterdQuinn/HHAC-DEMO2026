import { cache } from 'react'
import type { ServiceCategory } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getCompanyId } from '@/lib/tenant'
import { num, categoryLabel } from '@/lib/format'

export interface PricebookRow {
  id: string
  code: string
  name: string
  description: string | null
  category: ServiceCategory
  categoryName: string
  tier: string | null
  unitPrice: number
  unitCost: number
  margin: number
  marginPercent: number
  unit: string
  qbItemId: string | null
}

export const getPricebook = cache(async (): Promise<PricebookRow[]> => {
  const companyId = await getCompanyId()
  const rows = await prisma.pricebookItem.findMany({
    where: { companyId, active: true },
    orderBy: [{ sortOrder: 'asc' }],
  })

  return rows.map(p => {
    const price = num(p.unitPrice)
    const cost = num(p.unitCost)
    return {
      id: p.id,
      code: p.code,
      name: p.name,
      description: p.description,
      category: p.category,
      categoryName: categoryLabel(p.category),
      tier: p.tier,
      unitPrice: price,
      unitCost: cost,
      margin: price - cost,
      marginPercent: price > 0 ? ((price - cost) / price) * 100 : 0,
      unit: p.unit,
      qbItemId: p.qbItemId,
    }
  })
})

// ---------------------------------------------------------------------------
// Quote builder — Bronze / Silver / Gold assembled live from the pricebook
// ---------------------------------------------------------------------------

export type TierKey = 'bronze' | 'silver' | 'gold'

export interface QuoteTier {
  key: TierKey
  name: string
  tagline: string
  /** Marketing copy for the tier card — the "why this one" line. */
  blurb: string
  lines: {
    id: string
    code: string
    name: string
    description: string | null
    quantity: number
    unitPrice: number
    total: number
  }[]
  subtotal: number
  tax: number
  total: number
  /** Rough monthly payment at 0% for 60 months — the financing anchor. */
  monthly: number
  highlights: string[]
  warranty: string
}

export interface BuiltQuote {
  jobId: string
  category: ServiceCategory
  categoryName: string
  tiers: QuoteTier[]
  recommendedTier: TierKey
  taxRate: number
}

const TAX_RATE = 0.086 // Maricopa County combined rate

const TIER_META: Record<TierKey, { name: string; tagline: string; blurb: string; warranty: string; highlights: string[] }> = {
  bronze: {
    name: 'Bronze',
    tagline: 'Good',
    blurb: 'Gets the system running reliably today at the lowest up-front cost.',
    warranty: '1-year labor warranty',
    highlights: ['Meets code and manufacturer spec', 'Same-week scheduling', 'Standard parts'],
  },
  silver: {
    name: 'Silver',
    tagline: 'Better',
    blurb: 'The option most homeowners pick — better efficiency and a longer warranty for a modest step up.',
    warranty: '5-year parts & labor warranty',
    highlights: ['Lower monthly power bills', 'Quieter operation', 'Priority scheduling included'],
  },
  gold: {
    name: 'Gold',
    tagline: 'Best',
    blurb: 'Maximum efficiency and comfort, with the longest coverage we offer.',
    warranty: '10-year parts & labor warranty',
    highlights: ['Highest efficiency rating', 'Whole-home air quality', 'No overtime charges, ever'],
  },
}

const TIER_ORDER: TierKey[] = ['bronze', 'silver', 'gold']

/**
 * Builds the three-tier quote for a job by pulling every pricebook item that
 * matches the job's service category and grouping it by tier. Change a price
 * in the pricebook table and the presented quote changes with it.
 */
export const buildQuoteForJob = cache(async (jobId: string): Promise<BuiltQuote | null> => {
  const companyId = await getCompanyId()

  const job = await prisma.job.findFirst({
    where: { id: jobId, companyId },
    select: { id: true, category: true },
  })
  if (!job) return null

  const items = await prisma.pricebookItem.findMany({
    where: { companyId, active: true, category: job.category, tier: { not: null } },
    orderBy: { sortOrder: 'asc' },
  })

  const tiers: QuoteTier[] = TIER_ORDER.map(key => {
    const lines = items
      .filter(i => i.tier === key)
      .map(i => {
        const price = num(i.unitPrice)
        return {
          id: i.id,
          code: i.code,
          name: i.name,
          description: i.description,
          quantity: 1,
          unitPrice: price,
          total: price,
        }
      })

    const subtotal = lines.reduce((a, l) => a + l.total, 0)
    const tax = Math.round(subtotal * TAX_RATE * 100) / 100
    const total = subtotal + tax
    const meta = TIER_META[key]

    return {
      key,
      name: meta.name,
      tagline: meta.tagline,
      blurb: meta.blurb,
      lines,
      subtotal,
      tax,
      total,
      monthly: Math.ceil(total / 60),
      highlights: meta.highlights,
      warranty: meta.warranty,
    }
  }).filter(t => t.lines.length > 0)

  if (tiers.length === 0) return null

  return {
    jobId: job.id,
    category: job.category,
    categoryName: categoryLabel(job.category),
    // Middle option when all three exist — the classic anchoring play.
    recommendedTier: tiers.find(t => t.key === 'silver')?.key ?? tiers[0].key,
    tiers,
    taxRate: TAX_RATE,
  }
})
