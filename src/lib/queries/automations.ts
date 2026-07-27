import { cache } from 'react'
import { prisma } from '@/lib/prisma'
import { getCompanyId } from '@/lib/tenant'
import { relativeTime } from '@/lib/format'
import { AUTOMATIONS, automationDefaults, type AutomationSpec } from '@/lib/automations'

/** A catalog entry merged with this company's saved switch position. */
export interface AutomationView extends AutomationSpec {
  enabled: boolean
  /** Null when the automation has nothing to configure. */
  settingValue: number | null
  /** "2 hours ago" — formatted on the server so the browser can't disagree. */
  lastRunLabel: string
}

/**
 * Every automation, in catalog order, with the company's on/off state.
 *
 * Rows are created on first read rather than being required from the seed, so
 * an existing demo database picks the page up without a reseed. Keys in the
 * table that are no longer in the catalog are ignored.
 */
export const getAutomations = cache(async (): Promise<AutomationView[]> => {
  const companyId = await getCompanyId()

  let rows = await prisma.automation.findMany({ where: { companyId } })

  const missing = AUTOMATIONS.filter(spec => !rows.some(row => row.key === spec.key))
  if (missing.length > 0) {
    await prisma.automation.createMany({
      data: missing.map(spec => ({ companyId, key: spec.key, ...automationDefaults(spec) })),
      skipDuplicates: true,
    })
    rows = await prisma.automation.findMany({ where: { companyId } })
  }

  const now = Date.now()

  return AUTOMATIONS.map(spec => {
    const row = rows.find(r => r.key === spec.key)
    const defaults = automationDefaults(spec)
    return {
      ...spec,
      enabled: row?.enabled ?? defaults.enabled,
      settingValue: spec.setting ? row?.settingValue ?? defaults.settingValue : null,
      lastRunLabel: relativeTime(new Date(now - spec.lastRunMinutesAgo * 60_000)),
    }
  })
})
