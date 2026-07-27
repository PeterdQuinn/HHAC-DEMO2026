import { cache } from 'react'
import { prisma } from '@/lib/prisma'

/**
 * Tenant resolution.
 *
 * Every query in the app is scoped by companyId. Which company this deployment
 * serves comes from COMPANY_SLUG in the environment — so pointing the dashboard
 * at a different client is an env change plus a reseed, never a code change.
 *
 * When the product grows past one-company-per-deployment, this is the single
 * function that changes (resolve from subdomain / session instead of env).
 */

export const COMPANY_SLUG = process.env.COMPANY_SLUG || 'full-stack-services'

/**
 * The timezone the business operates in. Every date the UI shows is rendered in
 * it, so a server running in UTC and a browser in Phoenix agree on what "today"
 * is — otherwise the two disagree at night and React throws away the
 * server-rendered HTML.
 */
export const COMPANY_TIMEZONE = process.env.COMPANY_TIMEZONE || 'America/Phoenix'

/** "Sunday, July 26" in the company's timezone. Server-side only, by design. */
export function companyToday(now: Date = new Date()): string {
  return now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone: COMPANY_TIMEZONE,
  })
}

export interface CompanyContext {
  id: string
  slug: string
  name: string
  phone: string | null
  email: string | null
  address: string | null
  city: string | null
  state: string | null
}

/** Cached per-request so a page rendering ten components hits Postgres once. */
export const getCompany = cache(async (): Promise<CompanyContext> => {
  const company = await prisma.company.findUnique({
    where: { slug: COMPANY_SLUG },
    select: {
      id: true,
      slug: true,
      name: true,
      phone: true,
      email: true,
      address: true,
      city: true,
      state: true,
    },
  })

  if (!company) {
    throw new Error(
      `No company found for COMPANY_SLUG="${COMPANY_SLUG}". ` +
        `Run \`npm run db:seed\` to create it, or set COMPANY_SLUG in .env to match an existing company.`,
    )
  }

  return company
})

/** Shorthand for the many queries that only need the id. */
export async function getCompanyId(): Promise<string> {
  return (await getCompany()).id
}
