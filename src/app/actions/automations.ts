'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { getCompanyId } from '@/lib/tenant'
import { automationByKey, automationDefaults } from '@/lib/automations'

/**
 * Switching an automation on or off, and changing its one setting.
 *
 * Both writes go to the `automations` table so the position survives a refresh
 * — and gets put back by "Reset demo state". Nothing is scheduled and nothing is
 * sent; the page presents capabilities, it doesn't fire them.
 *
 * The key and the value are both checked against the catalog rather than
 * trusted, so a hand-made request can only ever write a value the UI offers.
 */

export async function setAutomationEnabled(key: string, enabled: boolean): Promise<{ ok: boolean }> {
  const spec = automationByKey(key)
  if (!spec) return { ok: false }

  const on = enabled === true
  const companyId = await getCompanyId()
  await prisma.automation.upsert({
    where: { companyId_key: { companyId, key } },
    create: { companyId, key, ...automationDefaults(spec), enabled: on },
    update: { enabled: on },
  })

  revalidatePath('/dashboard/automations')
  return { ok: true }
}

export async function setAutomationSetting(key: string, value: number): Promise<{ ok: boolean }> {
  const spec = automationByKey(key)
  if (!spec?.setting?.options.includes(value)) return { ok: false }

  const companyId = await getCompanyId()
  await prisma.automation.upsert({
    where: { companyId_key: { companyId, key } },
    create: { companyId, key, ...automationDefaults(spec), settingValue: value },
    update: { settingValue: value },
  })

  revalidatePath('/dashboard/automations')
  return { ok: true }
}
