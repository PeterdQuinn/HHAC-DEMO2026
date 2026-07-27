import { randomUUID } from 'node:crypto'
import { PrismaClient, type Prisma, type ServiceCategory } from '@prisma/client'
import {
  jobs as demoJobs,
  technicians as demoTechs,
  customers as demoCustomers,
} from '../src/lib/data'
import {
  pricebook,
  services,
  smallServices,
  firstNames,
  lastNames,
  streets,
  cities,
  areaCodes,
  partsCatalog,
  missedCallQueue,
  autoTextBody,
  type ServiceSeed,
} from './seed-catalog'
import { AUTOMATIONS, automationDefaults } from '../src/lib/automations'

const prisma = new PrismaClient()

// ---------------------------------------------------------------------------
// Config — everything tenant-specific comes from the environment
// ---------------------------------------------------------------------------

const CONFIG = {
  slug: process.env.COMPANY_SLUG || 'full-stack-services',
  name: process.env.COMPANY_NAME || 'Full Stack Services LLC',
  phone: process.env.COMPANY_PHONE || '(602) 555-0100',
  email: process.env.COMPANY_EMAIL || 'dispatch@fullstackservices.com',
  address: process.env.COMPANY_ADDRESS || '2200 E Camelback Rd, Suite 400',
  city: process.env.COMPANY_CITY || 'Phoenix',
  state: process.env.COMPANY_STATE || 'AZ',
  timezone: process.env.COMPANY_TIMEZONE || 'America/Phoenix',
}

/**
 * Revenue target per calendar month, keyed by month name so the numbers hold
 * whenever the trailing-12-month window is generated. October is the
 * fully-populated $33,000 month the Reports drill-down demo opens on.
 */
const MONTHLY_TARGETS: Record<number, number> = {
  1: 29400, // Jan
  2: 35700, // Feb
  3: 49800, // Mar
  4: 63200, // Apr
  5: 71400, // May
  6: 58300, // Jun
  7: 42100, // Jul
  8: 48200, // Aug
  9: 61400, // Sep
  10: 33000, // Oct  ← hero month
  11: 38600, // Nov
  12: 31200, // Dec
}

// ---------------------------------------------------------------------------
// Deterministic randomness — reseeding produces identical data
// ---------------------------------------------------------------------------

function mulberry32(seed: number) {
  let a = seed
  return function rng() {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rng = mulberry32(20260724)

const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)]
const int = (min: number, max: number): number => min + Math.floor(rng() * (max - min + 1))
const chance = (p: number): boolean => rng() < p

function weightedPick(pool: ServiceSeed[]): ServiceSeed {
  const total = pool.reduce((a, s) => a + s.weight, 0)
  let r = rng() * total
  for (const s of pool) {
    r -= s.weight
    if (r <= 0) return s
  }
  return pool[pool.length - 1]
}

// ---------------------------------------------------------------------------
// Date helpers — all UTC so month bucketing never drifts by timezone
// ---------------------------------------------------------------------------

const NOW = new Date()
const TODAY = new Date(Date.UTC(NOW.getUTCFullYear(), NOW.getUTCMonth(), NOW.getUTCDate()))

const utc = (y: number, m: number, d: number, h = 9, min = 0) => new Date(Date.UTC(y, m - 1, d, h, min))
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86400000)
const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 86400000)
const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate()

/** The trailing 12 months, oldest first, ending with the current month. */
function trailingMonths(count: number): { year: number; month: number }[] {
  const out: { year: number; month: number }[] = []
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(TODAY.getUTCFullYear(), TODAY.getUTCMonth() - i, 1))
    out.push({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 })
  }
  return out
}

const TIME_SLOTS = [
  '7:30 AM', '8:00 AM', '8:30 AM', '9:00 AM', '9:30 AM', '10:00 AM', '10:30 AM',
  '11:00 AM', '11:30 AM', '12:30 PM', '1:00 PM', '1:30 PM', '2:00 PM', '2:30 PM',
  '3:00 PM', '3:30 PM', '4:00 PM',
]

// ---------------------------------------------------------------------------
// Row builders
// ---------------------------------------------------------------------------

type Row<T> = T & { id: string }

const newId = () => randomUUID()

function slugEmail(name: string, i: number): string {
  const [first, last] = name.toLowerCase().split(' ')
  return `${first}.${(last ?? 'x')[0]}${i}@email.com`
}

function randomPhone(): string {
  return `(${pick(areaCodes)}) 555-${String(int(100, 999)).padStart(4, '0')}`
}

function randomAddress(): { address: string; city: string } {
  const city = pick(cities)
  return { address: `${int(100, 9899)} ${pick(streets)}, ${city}`, city }
}

// ---------------------------------------------------------------------------
// Seed
// ---------------------------------------------------------------------------

async function main() {
  console.log(`\n▸ Seeding "${CONFIG.name}" (slug: ${CONFIG.slug})`)

  // --- Company ------------------------------------------------------------
  const company = await prisma.company.upsert({
    where: { slug: CONFIG.slug },
    update: {
      name: CONFIG.name,
      phone: CONFIG.phone,
      email: CONFIG.email,
      address: CONFIG.address,
      city: CONFIG.city,
      state: CONFIG.state,
      timezone: CONFIG.timezone,
    },
    create: {
      slug: CONFIG.slug,
      name: CONFIG.name,
      legalName: CONFIG.name,
      phone: CONFIG.phone,
      email: CONFIG.email,
      address: CONFIG.address,
      city: CONFIG.city,
      state: CONFIG.state,
      timezone: CONFIG.timezone,
    },
  })
  const companyId = company.id
  // Staff emails follow the tenant's own domain, taken from COMPANY_EMAIL.
  const emailDomain = CONFIG.email.split('@')[1] ?? 'example.com'

  // --- Wipe this tenant's data (FK-safe order) ----------------------------
  console.log('  · clearing existing rows for this company')
  await prisma.quoteLine.deleteMany({ where: { companyId } })
  await prisma.quote.deleteMany({ where: { companyId } })
  await prisma.payment.deleteMany({ where: { companyId } })
  await prisma.purchase.deleteMany({ where: { companyId } })
  await prisma.invoice.deleteMany({ where: { companyId } })
  await prisma.missedCall.deleteMany({ where: { companyId } })
  await prisma.job.deleteMany({ where: { companyId } })
  await prisma.customer.deleteMany({ where: { companyId } })
  await prisma.technician.deleteMany({ where: { companyId } })
  await prisma.pricebookItem.deleteMany({ where: { companyId } })
  await prisma.integration.deleteMany({ where: { companyId } })
  await prisma.automation.deleteMany({ where: { companyId } })

  // --- Technicians --------------------------------------------------------
  const techRows: Prisma.TechnicianCreateManyInput[] = demoTechs.map(t => ({
    id: newId(),
    companyId,
    name: t.name,
    initials: t.initials,
    phone: t.phone,
    email: `${t.name.toLowerCase().replace(' ', '.')}@${emailDomain}`,
    status:
      t.status === 'on-job' ? 'ON_JOB'
      : t.status === 'en-route' ? 'EN_ROUTE'
      : t.status === 'off-duty' ? 'OFF_DUTY'
      : 'AVAILABLE',
    currentJobRef: t.currentJob,
    rating: t.rating,
    specialties: t.specialties,
    color: t.color,
    lifetimeJobs: t.completedJobs,
    active: true,
  }))
  await prisma.technician.createMany({ data: techRows })
  const techByName = new Map(techRows.map(t => [t.name, t.id!]))
  const techIds = techRows.map(t => t.id!)
  console.log(`  · ${techRows.length} technicians`)

  // Which specialties qualify a tech for each kind of work. Dispatch sends work
  // to people who can do it; a shop where the duct-cleaning tech keeps landing
  // system installs is the first thing an owner would call out.
  const CATEGORY_SPECIALTIES: Record<ServiceCategory, string[]> = {
    REPAIR: ['Furnace Repair', 'Emergency', 'AC Tune-Up'],
    INSTALL: ['New Install'],
    MAINTENANCE: ['AC Tune-Up', 'Maintenance', 'Inspection', 'Duct Cleaning'],
    EMERGENCY: ['Emergency'],
  }

  const qualifiedTechs = new Map<ServiceCategory, string[]>()
  for (const category of Object.keys(CATEGORY_SPECIALTIES) as ServiceCategory[]) {
    const wanted = CATEGORY_SPECIALTIES[category]
    const ids = techRows
      .filter(t => (t.specialties as string[]).some(s => wanted.includes(s)))
      .map(t => t.id!)
    qualifiedTechs.set(category, ids.length ? ids : techIds)
  }

  /** Mostly on-specialty, with some crossover — real shops cover call volume. */
  const assignTech = (category: ServiceCategory): string =>
    chance(0.88) ? pick(qualifiedTechs.get(category)!) : pick(techIds)

  /**
   * How often each tech's work comes back as warranty rework. Deliberately
   * uncorrelated with revenue: the biggest earners here are not the cleanest
   * workers, which is what makes the performance table worth reading.
   */
  const CALLBACK_RATE: Record<string, number> = {
    'Tom Briggs': 0.082,     // big installs, sloppiest finish work
    'Dana Lee': 0.075,       // highest revenue in the shop — and real rework
    'Jason Torres': 0.055,
    'Aaron Silva': 0.050,    // newest tech
    'Carlos Mendez': 0.045,
    'Mike Reyes': 0.038,     // busiest by job count, middling rework
    'Jess Park': 0.030,
    'Rachel Kim': 0.018,     // lowest volume, cleanest work
  }
  const techNameById = new Map(techRows.map(t => [t.id!, t.name]))
  const callbackRateFor = (techId: string): number =>
    CALLBACK_RATE[techNameById.get(techId) ?? ''] ?? 0.04

  /**
   * Selling ability is its own trait, independent of callback rate and volume.
   * The strongest closer here is not the highest-revenue tech, so the Close
   * Rate column tells the owner something the revenue column doesn't.
   */
  const CLOSE_RATE: Record<string, number> = {
    'Jason Torres': 0.62,
    'Dana Lee': 0.54,
    'Tom Briggs': 0.47,
    'Mike Reyes': 0.43,
    'Aaron Silva': 0.37,
    'Jess Park': 0.34,
    'Carlos Mendez': 0.29,
    'Rachel Kim': 0.26,
  }
  const closeRateFor = (techId: string): number =>
    CLOSE_RATE[techNameById.get(techId) ?? ''] ?? 0.42

  // --- Customers ----------------------------------------------------------
  const months = trailingMonths(12)
  const customerRows: Prisma.CustomerCreateManyInput[] = []

  // The 15 named customers carried over from the original demo data.
  demoCustomers.forEach((c, i) => {
    customerRows.push({
      id: newId(),
      companyId,
      name: c.name,
      phone: c.phone,
      email: c.email,
      address: c.address,
      city: c.address.split(', ').pop() ?? 'Phoenix',
      membership: c.membership,
      source: 'quickbooks',
      qbId: `QB-CUST-${1000 + i}`,
      // Long-standing accounts — created before the reporting window opens.
      createdAt: addDays(TODAY, -int(400, 900)),
    })
  })

  // A believable book of business, with new accounts landing every month so
  // the "new customers" stat on the monthly report is real.
  let custSeq = demoCustomers.length
  const newCustomersByMonth = new Map<string, string[]>()
  // Two customers sharing a name or a phone number reads as a broken import.
  const usedNames = new Set(demoCustomers.map(c => c.name))
  const usedPhones = new Set(demoCustomers.map(c => c.phone))
  function uniqueName(): string {
    for (let i = 0; i < 200; i++) {
      const candidate = `${pick(firstNames)} ${pick(lastNames)}`
      if (!usedNames.has(candidate)) { usedNames.add(candidate); return candidate }
    }
    const fallback = `${pick(firstNames)} ${pick(lastNames)} ${usedNames.size}`
    usedNames.add(fallback)
    return fallback
  }
  function uniquePhone(): string {
    for (let i = 0; i < 500; i++) {
      const candidate = randomPhone()
      if (!usedPhones.has(candidate)) { usedPhones.add(candidate); return candidate }
    }
    throw new Error('exhausted phone number pool')
  }
  for (const { year, month } of months) {
    const ids: string[] = []
    const count = int(4, 9)
    for (let i = 0; i < count; i++) {
      const name = uniqueName()
      const { address, city } = randomAddress()
      const id = newId()
      const dim = daysInMonth(year, month)
      const maxDay =
        year === TODAY.getUTCFullYear() && month === TODAY.getUTCMonth() + 1
          ? TODAY.getUTCDate()
          : dim
      customerRows.push({
        id,
        companyId,
        name,
        phone: uniquePhone(),
        email: slugEmail(name, ++custSeq),
        address,
        city,
        membership: chance(0.32),
        source: 'quickbooks',
        qbId: `QB-CUST-${1000 + custSeq}`,
        createdAt: utc(year, month, int(1, Math.max(1, maxDay)), int(8, 17)),
      })
      ids.push(id)
    }
    newCustomersByMonth.set(`${year}-${String(month).padStart(2, '0')}`, ids)
  }

  await prisma.customer.createMany({ data: customerRows })
  const customerByName = new Map(customerRows.map(c => [c.name, c.id!]))
  console.log(`  · ${customerRows.length} customers`)

  /** Customers that existed on a given date — jobs can only belong to these. */
  const customersSortedByCreation = [...customerRows].sort(
    (a, b) => new Date(a.createdAt as Date).getTime() - new Date(b.createdAt as Date).getTime(),
  )
  function customerAvailableOn(date: Date): Prisma.CustomerCreateManyInput {
    const eligible = customersSortedByCreation.filter(
      c => new Date(c.createdAt as Date).getTime() <= date.getTime(),
    )
    const pool = eligible.length > 0 ? eligible : customersSortedByCreation
    return pool[Math.floor(rng() * pool.length)]
  }

  // --- Pricebook ----------------------------------------------------------
  const pricebookRows: Prisma.PricebookItemCreateManyInput[] = pricebook.map((p, i) => ({
    id: newId(),
    companyId,
    code: p.code,
    name: p.name,
    description: p.description ?? null,
    category: p.category,
    tier: p.tier ?? null,
    unitPrice: p.unitPrice,
    unitCost: p.unitCost,
    unit: p.unit ?? 'each',
    taxable: true,
    qbItemId: `QB-ITEM-${2000 + i}`,
    active: true,
    sortOrder: i,
  }))
  await prisma.pricebookItem.createMany({ data: pricebookRows })
  console.log(`  · ${pricebookRows.length} pricebook items`)

  // Tier totals, computed once from the pricebook — the same numbers the
  // live quote presenter derives at request time.
  const tierBundle = (category: ServiceCategory, tier: string) =>
    pricebookRows.filter(p => p.category === category && p.tier === tier)
  const tierTotal = (category: ServiceCategory, tier: string) =>
    tierBundle(category, tier).reduce((a, p) => a + Number(p.unitPrice), 0)

  // --- Jobs ---------------------------------------------------------------
  const jobRows: Prisma.JobCreateManyInput[] = []
  let jobSeq = 0

  /**
   * Picks jobs until their amounts sum to exactly `target`: big-ticket work
   * first, then small-ticket, then a final line for the remainder.
   */
  function pickJobsForTarget(target: number): ServiceSeed[] {
    const picks: ServiceSeed[] = []
    let sum = 0
    while (target - sum > 8000) {
      const s = weightedPick(services)
      picks.push(s)
      sum += s.amount
    }
    // Stop above the largest small-ticket price so the leftover always lands in
    // a believable range for a single time-and-materials call.
    while (target - sum >= 589) {
      const s = weightedPick(smallServices)
      picks.push(s)
      sum += s.amount
    }
    // Time-and-materials work genuinely varies in price, so it's the honest
    // place to absorb the remainder. Fixed-price services keep fixed prices —
    // an owner scanning the list would notice a $103 "AC Tune-Up".
    const remainder = target - sum
    if (remainder > 0) {
      picks.push({ serviceType: 'Diagnostic & Repair (T&M)', category: 'REPAIR', amount: remainder, weight: 1 })
    }
    return picks
  }

  const isCurrentMonth = (y: number, m: number) =>
    y === TODAY.getUTCFullYear() && m === TODAY.getUTCMonth() + 1

  // Today's board comes straight from the original demo data, so the Overview
  // and Jobs pages look exactly like the hardcoded version did.
  const todaysCompletedRevenue = demoJobs
    .filter(j => j.status === 'completed')
    .reduce((a, j) => a + j.amount, 0)

  for (const { year, month } of months) {
    const target = MONTHLY_TARGETS[month]
    const current = isCurrentMonth(year, month)
    // In the current month, today's hardcoded board covers part of the target.
    const historicalTarget = current ? Math.max(0, target - todaysCompletedRevenue) : target
    const lastDay = current ? Math.max(1, TODAY.getUTCDate() - 1) : daysInMonth(year, month)

    const picks = pickJobsForTarget(historicalTarget)

    for (const s of picks) {
      const day = int(1, lastDay)
      const scheduledAt = utc(year, month, day, int(7, 16), pick([0, 30]))
      const customer = customerAvailableOn(scheduledAt)
      const technicianId = assignTech(s.category)
      jobRows.push({
        id: newId(),
        companyId,
        number: `JOB-${String(++jobSeq).padStart(5, '0')}`,
        customerId: customer.id!,
        technicianId,
        serviceType: s.serviceType,
        category: s.category,
        status: 'COMPLETED',
        scheduledAt,
        timeLabel: pick(TIME_SLOTS),
        completedAt: new Date(scheduledAt.getTime() + int(1, 5) * 3600000),
        address: customer.address ?? null,
        notes: '',
        amount: s.amount,
      })
    }

    // A few cancellations each month — zero revenue, but they make the job
    // tables read like a real dispatch log.
    for (let i = 0; i < int(1, 3); i++) {
      const day = int(1, lastDay)
      const scheduledAt = utc(year, month, day, int(7, 16))
      const customer = customerAvailableOn(scheduledAt)
      const s = weightedPick(smallServices)
      jobRows.push({
        id: newId(),
        companyId,
        number: `JOB-${String(++jobSeq).padStart(5, '0')}`,
        customerId: customer.id!,
        technicianId: assignTech(s.category),
        serviceType: s.serviceType,
        category: s.category,
        status: 'CANCELLED',
        scheduledAt,
        timeLabel: pick(TIME_SLOTS),
        completedAt: null,
        address: customer.address ?? null,
        notes: pick(['Customer rescheduled', 'No access to property', 'Cancelled — went with another quote']),
        amount: 0,
      })
    }
  }

  // Today's dispatch board (from src/lib/data.ts).
  //
  // These three start life in the Unassigned queue. JOB-1045 is the emergency
  // the demo hinges on: a 108°F no-cooling call sitting unassigned while every
  // tech is on routine work, so the dispatcher can visibly pull someone over.
  const UNASSIGNED_AT_START = new Set(['JOB-1045', 'JOB-1050', 'JOB-1054'])

  const todayJobIdByNumber = new Map<string, string>()
  for (const j of demoJobs) {
    const id = newId()
    todayJobIdByNumber.set(j.id, id)
    const category: ServiceCategory =
      j.type === 'New Install' ? 'INSTALL'
      : j.type === 'Emergency' ? 'EMERGENCY'
      : j.type === 'Furnace Repair' ? 'REPAIR'
      : 'MAINTENANCE'
    const customerId = customerByName.get(j.customer)
    if (!customerId) continue
    const [hourRaw, rest] = j.scheduledTime.split(':')
    const minute = parseInt(rest, 10)
    const pm = j.scheduledTime.includes('PM')
    let hour = parseInt(hourRaw, 10)
    if (pm && hour !== 12) hour += 12
    const scheduledAt = new Date(
      Date.UTC(TODAY.getUTCFullYear(), TODAY.getUTCMonth(), TODAY.getUTCDate(), hour, minute),
    )
    const startsUnassigned = UNASSIGNED_AT_START.has(j.id)
    const boardTechId = startsUnassigned ? null : techByName.get(j.tech) ?? null
    const boardStatus =
      startsUnassigned ? 'PENDING'
      : j.status === 'completed' ? 'COMPLETED'
      : j.status === 'in-progress' ? 'IN_PROGRESS'
      : j.status === 'dispatched' ? 'DISPATCHED'
      : j.status === 'cancelled' ? 'CANCELLED'
      : 'DISPATCHED'

    jobRows.push({
      id,
      companyId,
      number: j.id,
      customerId,
      technicianId: boardTechId,
      baselineTechnicianId: boardTechId,
      baselineStatus: boardStatus,
      serviceType: j.type,
      category,
      status: boardStatus,
      scheduledAt,
      timeLabel: j.scheduledTime,
      completedAt: j.status === 'completed' ? new Date(scheduledAt.getTime() + 2 * 3600000) : null,
      address: j.address,
      notes: j.notes,
      amount: j.amount,
    })
  }

  // --- Warranty callbacks -------------------------------------------------
  // A callback is a second visit to the SAME customer for the SAME service
  // category within 30 days of the original — which is also how you'd detect
  // one without the flag. Warranty work is unbilled, so amount is 0 and the
  // monthly revenue targets above are unaffected.
  const callbackRows: Prisma.JobCreateManyInput[] = []
  for (const original of jobRows) {
    if (original.status !== 'COMPLETED' || !original.completedAt || !original.technicianId) continue
    if (Number(original.amount) <= 0) continue
    if (!chance(callbackRateFor(original.technicianId))) continue

    const scheduledAt = addDays(new Date(original.completedAt as Date), int(3, 27))
    if (scheduledAt > TODAY) continue // hasn't happened yet

    callbackRows.push({
      id: newId(),
      companyId,
      number: `JOB-${String(++jobSeq).padStart(5, '0')}`,
      customerId: original.customerId,
      // Usually the same tech goes back to fix their own work.
      technicianId: chance(0.7) ? original.technicianId : assignTech(original.category),
      serviceType: 'Warranty Callback',
      category: original.category,
      status: 'COMPLETED',
      scheduledAt,
      timeLabel: pick(TIME_SLOTS),
      completedAt: new Date(scheduledAt.getTime() + int(1, 3) * 3600000),
      address: original.address ?? null,
      notes: `Warranty callback on ${original.number} — no charge`,
      amount: 0,
      isCallback: true,
      callbackOfJobId: original.id!,
    })
  }
  jobRows.push(...callbackRows)

  await prisma.job.createMany({ data: jobRows })
  console.log(`  · ${jobRows.length} jobs (${callbackRows.length} warranty callbacks)`)

  // --- Invoices, payments -------------------------------------------------
  const invoiceRows: Prisma.InvoiceCreateManyInput[] = []
  const paymentRows: Prisma.PaymentCreateManyInput[] = []
  let invSeq = 2000

  const completedJobs = jobRows
    .filter(j => j.status === 'COMPLETED' && Number(j.amount) > 0)
    // Numbered in the order they're issued — invoice numbers that run backwards
    // against their dates is the kind of thing a bookkeeper spots instantly.
    .sort((a, b) => new Date(a.completedAt as Date).getTime() - new Date(b.completedAt as Date).getTime())

  for (const job of completedJobs) {
    const issuedAt = new Date(job.completedAt as Date)
    const dueAt = addDays(issuedAt, 15)
    const age = daysBetween(issuedAt, TODAY)

    // Older receivables settle; recent ones are still working through the
    // pipeline. That spread is what fills the aging buckets.
    let paid: boolean
    if (age > 75) paid = chance(0.98)
    else if (age > 45) paid = chance(0.85)
    else if (age > 20) paid = chance(0.75)
    else paid = chance(0.55)

    const pastDue = dueAt.getTime() < TODAY.getTime()
    let status: 'PAID' | 'OVERDUE' | 'SENT' | 'DRAFT'
    let paidAt: Date | null = null

    if (paid) {
      status = 'PAID'
      const maxLag = Math.max(1, Math.min(28, age))
      paidAt = addDays(issuedAt, int(1, maxLag))
    } else if (pastDue) {
      status = 'OVERDUE'
    } else {
      status = age <= 2 && chance(0.4) ? 'DRAFT' : 'SENT'
    }

    const invoiceId = newId()
    invoiceRows.push({
      id: invoiceId,
      companyId,
      number: `INV-${++invSeq}`,
      customerId: job.customerId,
      jobId: job.id!,
      technicianId: job.technicianId ?? null,
      jobType: job.serviceType,
      amount: job.amount as number,
      issuedAt,
      dueAt,
      paidAt,
      status,
      // Nothing is synced until QuickBooks is connected in the demo.
      qbStatus: 'PENDING',
      qbInvoiceId: null,
    })

    if (paidAt) {
      paymentRows.push({
        id: newId(),
        companyId,
        invoiceId,
        customerId: job.customerId,
        amount: job.amount as number,
        method: Number(job.amount) > 3000
          ? pick(['FINANCING', 'CHECK', 'ACH'] as const)
          : pick(['CARD', 'CARD', 'CHECK', 'ACH', 'CASH'] as const),
        receivedAt: paidAt,
        reference: `PMT-${int(100000, 999999)}`,
      })
    }
  }

  await prisma.invoice.createMany({ data: invoiceRows })
  await prisma.payment.createMany({ data: paymentRows })
  console.log(`  · ${invoiceRows.length} invoices, ${paymentRows.length} payments`)

  // --- Purchases (money out) ---------------------------------------------
  const purchaseRows: Prisma.PurchaseCreateManyInput[] = []
  for (const job of jobRows) {
    if (job.status === 'CANCELLED') continue
    const revenue = Number(job.amount)
    if (revenue <= 0) continue

    // Material cost has to stay under the job's revenue, or the report shows
    // the shop losing money on a tune-up. ~55% is a realistic ceiling.
    let budget = revenue * 0.55
    const cat = job.category
    const count =
      cat === 'INSTALL' ? int(2, 4)
      : cat === 'REPAIR' || cat === 'EMERGENCY' ? int(1, 2)
      : chance(0.5) ? 1 : 0

    const eligible =
      cat === 'INSTALL'
        ? partsCatalog.filter(p => p.category === 'Equipment' || p.category === 'Materials')
        : partsCatalog.filter(p => p.category !== 'Equipment')

    for (let i = 0; i < count; i++) {
      const affordable = eligible.filter(p => p.cost <= budget)
      if (affordable.length === 0) break
      const part = affordable[Math.floor(rng() * affordable.length)]
      budget -= part.cost
      purchaseRows.push({
        id: newId(),
        companyId,
        jobId: job.id!,
        item: part.item,
        vendor: part.vendor,
        quantity: 1,
        cost: part.cost,
        purchasedAt: addDays(new Date(job.scheduledAt as Date), -int(0, 2)),
        category: part.category,
      })
    }
  }
  await prisma.purchase.createMany({ data: purchaseRows })
  console.log(`  · ${purchaseRows.length} purchases`)

  // --- Quotes -------------------------------------------------------------
  const quoteRows: Prisma.QuoteCreateManyInput[] = []
  const quoteLineRows: Prisma.QuoteLineCreateManyInput[] = []
  let quoteSeq = 5000

  const quoteCategories: ServiceCategory[] = ['INSTALL', 'INSTALL', 'REPAIR', 'MAINTENANCE', 'EMERGENCY']

  for (const { year, month } of months) {
    const current = isCurrentMonth(year, month)
    const lastDay = current ? TODAY.getUTCDate() : daysInMonth(year, month)
    // Enough volume that a 90-day window is a meaningful sample per tech.
    const count = int(18, 28)

    for (let i = 0; i < count; i++) {
      const sentAt = utc(year, month, int(1, lastDay), int(9, 17))
      const customer = customerAvailableOn(sentAt)
      const category = pick(quoteCategories)
      const bronze = tierTotal(category, 'bronze')
      const silver = tierTotal(category, 'silver')
      const gold = tierTotal(category, 'gold')

      const quoteTechId = assignTech(category)
      const roll = rng()
      const closed = roll < closeRateFor(quoteTechId)
      const declined = !closed && roll < closeRateFor(quoteTechId) + 0.24
      const selectedTier = closed ? pick(['bronze', 'silver', 'silver', 'gold'] as const) : null
      const amount =
        selectedTier === 'bronze' ? bronze
        : selectedTier === 'gold' ? gold
        : silver

      const quoteId = newId()
      quoteRows.push({
        id: quoteId,
        companyId,
        number: `QTE-${++quoteSeq}`,
        customerId: customer.id!,
        jobId: null,
        technicianId: quoteTechId,
        title: `${category.charAt(0) + category.slice(1).toLowerCase()} — ${customer.name}`,
        status: closed ? 'ACCEPTED' : declined ? 'DECLINED' : 'SENT',
        selectedTier,
        bronzeTotal: bronze,
        silverTotal: silver,
        goldTotal: gold,
        amount,
        sentAt,
        decidedAt: closed || declined ? addDays(sentAt, int(1, 12)) : null,
        validUntil: addDays(sentAt, 30),
      })

      // Snapshot every tier that was presented.
      for (const tier of ['bronze', 'silver', 'gold'] as const) {
        tierBundle(category, tier).forEach((item, idx) => {
          quoteLineRows.push({
            id: newId(),
            companyId,
            quoteId,
            pricebookItemId: item.id!,
            tier,
            name: item.name,
            description: item.description ?? null,
            quantity: 1,
            unitPrice: item.unitPrice as number,
            total: item.unitPrice as number,
            sortOrder: idx,
          })
        })
      }
    }
  }

  await prisma.quote.createMany({ data: quoteRows })
  for (let i = 0; i < quoteLineRows.length; i += 2000) {
    await prisma.quoteLine.createMany({ data: quoteLineRows.slice(i, i + 2000) })
  }
  console.log(`  · ${quoteRows.length} quotes, ${quoteLineRows.length} quote lines`)

  // --- Missed calls (Twilio walkthrough queue) ----------------------------
  const missedRows: Prisma.MissedCallCreateManyInput[] = missedCallQueue.map((c, i) => ({
    id: newId(),
    companyId,
    callerName: c.callerName,
    callerPhone: c.callerPhone,
    callerAddress: c.callerAddress,
    reason: c.reason,
    receivedAt: new Date(NOW.getTime() - (i + 1) * 11 * 60000),
    autoTextSentAt: null,
    autoTextBody: autoTextBody(CONFIG.name),
    status: 'MISSED',
    customerId: null,
  }))
  await prisma.missedCall.createMany({ data: missedRows })
  console.log(`  · ${missedRows.length} missed calls queued`)

  // --- Integrations -------------------------------------------------------
  await prisma.integration.createMany({
    data: [
      {
        id: newId(),
        companyId,
        provider: 'quickbooks',
        status: 'disconnected',
        connectedAt: null,
        lastSyncedAt: null,
        accountName: null,
      },
      {
        id: newId(),
        companyId,
        provider: 'twilio',
        status: 'demo',
        connectedAt: null,
        lastSyncedAt: null,
        accountName: 'Demo line (602) 555-0100',
      },
    ],
  })

  // --- Automations (switch positions for /dashboard/automations) ----------
  await prisma.automation.createMany({
    data: AUTOMATIONS.map(spec => ({
      id: newId(),
      companyId,
      key: spec.key,
      ...automationDefaults(spec),
    })),
  })
  console.log(`  · ${AUTOMATIONS.length} automations (${AUTOMATIONS.filter(a => a.defaultEnabled).length} switched on)`)

  // --- Summary ------------------------------------------------------------
  const octKey = months.find(m => m.month === 10)
  console.log('\n  Revenue by month (completed jobs):')
  for (const { year, month } of months) {
    const total = jobRows
      .filter(j => {
        const d = new Date(j.scheduledAt as Date)
        return (
          j.status === 'COMPLETED' &&
          d.getUTCFullYear() === year &&
          d.getUTCMonth() + 1 === month
        )
      })
      .reduce((a, j) => a + Number(j.amount), 0)
    const label = new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString('en-US', {
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    })
    const marker = month === 10 ? '  ← hero month' : ''
    console.log(`    ${label.padEnd(10)} $${total.toLocaleString().padStart(8)}${marker}`)
  }

  if (octKey) {
    console.log(
      `\n✓ Seed complete. Open /dashboard/reports and click ${new Date(
        Date.UTC(octKey.year, 9, 1),
      ).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })}.`,
    )
  } else {
    console.log('\n✓ Seed complete.')
  }
}

main()
  .catch(e => {
    console.error('\n✕ Seed failed:\n', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
