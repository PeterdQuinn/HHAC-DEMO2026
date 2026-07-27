'use server'

import { revalidatePath } from 'next/cache'
import type { JobStatus, ServiceCategory, InvoiceStatus, TechStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getCompanyId } from '@/lib/tenant'
import { syncTechnicianStatuses } from '@/lib/dispatch-sync'

/**
 * Live record creation — the "New Job" / "Add Customer" buttons.
 *
 * Everything written here is a real row in the tenant's database, flagged
 * `demoCreated` so "Reset demo state" can take it back out again. New records
 * deliberately carry no special casing anywhere else: an unassigned job is
 * unassigned the same way a seeded one is, so it lands in the dispatch queue,
 * and a new technician is just a technician, so they get a lane.
 */

export interface SaveResult {
  ok: boolean
  /**
   * Field name → plain-English problem, for showing under the input. The
   * special key `_form` is a whole-form problem shown above the fields.
   */
  errors?: Record<string, string>
  /** What was created, for the success message. */
  created?: { id: string; label: string }
}

/**
 * Anything unexpected — a dropped connection, a constraint we didn't anticipate
 * — comes back as a message the dispatcher can read. Throwing here would unmount
 * the form mid-demo and lose everything they typed.
 */
async function guard(work: () => Promise<SaveResult>): Promise<SaveResult> {
  try {
    return await work()
  } catch (err) {
    console.error('[records] save failed', err)
    return {
      ok: false,
      errors: { _form: 'Something went wrong saving that. Check the details and try again.' },
    }
  }
}

// --- helpers ---------------------------------------------------------------

const TECH_COLORS = ['#3B82F6', '#8B5CF6', '#10B981', '#F59E0B', '#EC4899', '#EF4444', '#06B6D4', '#84CC16']

function clean(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

/** Next number in a "JOB-1045" / "INV-897" series, per company. */
async function nextNumber(companyId: string, prefix: 'JOB' | 'INV'): Promise<string> {
  const rows =
    prefix === 'JOB'
      ? await prisma.job.findMany({ where: { companyId }, select: { number: true } })
      : await prisma.invoice.findMany({ where: { companyId }, select: { number: true } })

  let max = 0
  for (const r of rows) {
    const digits = r.number.match(/(\d+)\s*$/)?.[1]
    if (!digits) continue
    const n = parseInt(digits, 10)
    if (n > max) max = n
  }
  return `${prefix}-${max + 1}`
}

/** "8:00 AM" from 24-hour parts — the label the dispatch board prints. */
function timeLabelFrom(hour: number, minute: number): string {
  const suffix = hour >= 12 ? 'PM' : 'AM'
  const h12 = hour % 12 === 0 ? 12 : hour % 12
  return `${h12}:${String(minute).padStart(2, '0')} ${suffix}`
}

/**
 * Dates are stored as UTC wall-clock throughout this app (the seed does the
 * same, and every formatter renders with timeZone: 'UTC'), so what the
 * dispatcher types is what every screen shows.
 */
function utcFromDate(date: string): Date | null {
  const m = date.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!m) return null
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])))
  return Number.isNaN(d.getTime()) ? null : d
}

function utcFromDateTime(date: string, time: string): { at: Date; label: string } | null {
  const day = utcFromDate(date)
  const t = time.match(/^(\d{1,2}):(\d{2})$/)
  if (!day || !t) return null
  const hour = Number(t[1])
  const minute = Number(t[2])
  if (hour > 23 || minute > 59) return null
  return {
    at: new Date(day.getTime() + hour * 3600000 + minute * 60000),
    label: timeLabelFrom(hour, minute),
  }
}

function isValidAmount(raw: string): boolean {
  if (raw === '') return true // amount is optional on a job
  const n = Number(raw)
  return Number.isFinite(n) && n >= 0
}

// --- customers -------------------------------------------------------------

export interface NewCustomerInput {
  name: string
  phone: string
  email: string
  address: string
  membership: string // 'member' | 'standard'
}

async function createCustomerImpl(input: NewCustomerInput): Promise<SaveResult> {
  const companyId = await getCompanyId()
  const errors: Record<string, string> = {}

  const name = clean(input.name)
  const phone = clean(input.phone)
  const email = clean(input.email)
  const address = clean(input.address)

  if (!name) errors.name = 'Please enter the customer’s name.'
  if (!phone) errors.phone = 'Please enter a phone number so the crew can reach them.'
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    errors.email = 'That email address doesn’t look right — check for a typo.'
  }
  if (Object.keys(errors).length) return { ok: false, errors }

  const customer = await prisma.customer.create({
    data: {
      companyId,
      name,
      phone,
      email: email || null,
      address: address || null,
      city: address ? address.split(', ').pop() ?? null : null,
      membership: input.membership === 'member',
      source: 'added-by-office',
      demoCreated: true,
    },
  })

  revalidatePath('/dashboard', 'layout')
  return { ok: true, created: { id: customer.id, label: customer.name } }
}

// --- technicians -----------------------------------------------------------

export interface NewTechnicianInput {
  name: string
  phone: string
  email: string
  specialties: string[]
  status: string // 'AVAILABLE' | 'OFF_DUTY'
}

async function createTechnicianImpl(input: NewTechnicianInput): Promise<SaveResult> {
  const companyId = await getCompanyId()
  const errors: Record<string, string> = {}

  const name = clean(input.name)
  const phone = clean(input.phone)
  const email = clean(input.email)
  const specialties = (input.specialties ?? []).map(clean).filter(Boolean)

  if (!name) errors.name = 'Please enter the technician’s name.'
  if (!phone) errors.phone = 'Please enter a phone number — dispatch needs to reach them.'
  if (specialties.length === 0) errors.specialties = 'Pick at least one type of work they handle.'
  if (Object.keys(errors).length) return { ok: false, errors }

  const initials =
    name
      .split(/\s+/)
      .map(part => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'T'

  const count = await prisma.technician.count({ where: { companyId } })
  const status: TechStatus = input.status === 'OFF_DUTY' ? 'OFF_DUTY' : 'AVAILABLE'

  const tech = await prisma.technician.create({
    data: {
      companyId,
      name,
      initials,
      phone,
      email: email || null,
      status,
      specialties,
      color: TECH_COLORS[count % TECH_COLORS.length],
      demoCreated: true,
    },
  })

  revalidatePath('/dashboard', 'layout')
  return { ok: true, created: { id: tech.id, label: tech.name } }
}

// --- jobs ------------------------------------------------------------------

export interface NewJobInput {
  customerId: string
  /** Filled in instead of customerId when the office is adding someone new. */
  newCustomerName: string
  newCustomerPhone: string
  serviceType: string
  category: string
  address: string
  date: string // YYYY-MM-DD
  time: string // HH:MM
  technicianId: string
  amount: string
  notes: string
}

const CATEGORIES: ServiceCategory[] = ['REPAIR', 'INSTALL', 'MAINTENANCE', 'EMERGENCY']

async function createJobImpl(input: NewJobInput): Promise<SaveResult> {
  const companyId = await getCompanyId()
  const errors: Record<string, string> = {}

  const serviceType = clean(input.serviceType)
  const address = clean(input.address)
  const notes = clean(input.notes)
  const amountRaw = clean(input.amount)
  const newCustomerName = clean(input.newCustomerName)
  const newCustomerPhone = clean(input.newCustomerPhone)
  const addingCustomer = !input.customerId && !!newCustomerName

  if (!input.customerId && !newCustomerName) {
    errors.customerId = 'Pick a customer, or add a new one.'
  }
  if (addingCustomer && !newCustomerPhone) {
    errors.newCustomerPhone = 'Please enter a phone number for the new customer.'
  }
  if (!serviceType) errors.serviceType = 'What kind of work is this? e.g. AC Tune-Up.'
  if (!CATEGORIES.includes(input.category as ServiceCategory)) {
    errors.category = 'Pick the type of job.'
  }
  const when = utcFromDateTime(input.date, input.time)
  if (!when) errors.date = 'Please pick a date and a time for the visit.'
  if (!isValidAmount(amountRaw)) errors.amount = 'Enter a dollar amount, or leave it blank.'
  if (Object.keys(errors).length) return { ok: false, errors }

  // Quick-add customer, flagged the same way so reset takes it back out.
  let customerId = input.customerId
  if (!customerId) {
    const created = await prisma.customer.create({
      data: {
        companyId,
        name: newCustomerName,
        phone: newCustomerPhone,
        address: address || null,
        source: 'added-by-office',
        demoCreated: true,
      },
    })
    customerId = created.id
  } else {
    const exists = await prisma.customer.findFirst({ where: { id: customerId, companyId } })
    if (!exists) return { ok: false, errors: { customerId: 'That customer is no longer on file.' } }
  }

  let technicianId: string | null = input.technicianId || null
  if (technicianId) {
    const tech = await prisma.technician.findFirst({ where: { id: technicianId, companyId } })
    if (!tech) technicianId = null
  }

  const number = await nextNumber(companyId, 'JOB')

  const job = await prisma.job.create({
    data: {
      companyId,
      number,
      customerId,
      technicianId,
      serviceType,
      category: input.category as ServiceCategory,
      // Unassigned work sits in the queue exactly like a seeded PENDING job.
      status: (technicianId ? 'DISPATCHED' : 'PENDING') as JobStatus,
      scheduledAt: when!.at,
      timeLabel: when!.label,
      address: address || null,
      notes: notes || null,
      amount: amountRaw === '' ? 0 : Number(amountRaw),
      demoCreated: true,
    },
  })

  await syncTechnicianStatuses(companyId)
  revalidatePath('/dashboard', 'layout')
  return { ok: true, created: { id: job.id, label: `${job.number} — ${serviceType}` } }
}

// --- invoices --------------------------------------------------------------

export interface NewInvoiceInput {
  customerId: string
  jobId: string
  amount: string
  issuedAt: string // YYYY-MM-DD
  dueAt: string // YYYY-MM-DD
  status: string
}

const INVOICE_STATUSES: InvoiceStatus[] = ['DRAFT', 'SENT', 'PAID', 'OVERDUE']

async function createInvoiceImpl(input: NewInvoiceInput): Promise<SaveResult> {
  const companyId = await getCompanyId()
  const errors: Record<string, string> = {}

  const amountRaw = clean(input.amount)
  const amount = Number(amountRaw)

  if (!input.customerId) errors.customerId = 'Pick the customer this invoice is for.'
  if (amountRaw === '' || !Number.isFinite(amount) || amount <= 0) {
    errors.amount = 'Enter the invoice amount, e.g. 450.'
  }
  const issued = utcFromDate(input.issuedAt)
  const due = utcFromDate(input.dueAt)
  if (!issued) errors.issuedAt = 'Please pick the date this invoice went out.'
  if (!due) errors.dueAt = 'Please pick a due date.'
  if (issued && due && due < issued) errors.dueAt = 'The due date can’t be before the issue date.'
  if (!INVOICE_STATUSES.includes(input.status as InvoiceStatus)) errors.status = 'Pick a status.'
  if (Object.keys(errors).length) return { ok: false, errors }

  const customer = await prisma.customer.findFirst({ where: { id: input.customerId, companyId } })
  if (!customer) return { ok: false, errors: { customerId: 'That customer is no longer on file.' } }

  // Linking a job is optional; when there is one it carries the work type and
  // the tech through to the invoice, same as a seeded row.
  let jobId: string | null = null
  let jobType: string | null = null
  let technicianId: string | null = null
  if (input.jobId) {
    const job = await prisma.job.findFirst({
      where: { id: input.jobId, companyId, invoice: null },
      select: { id: true, serviceType: true, technicianId: true },
    })
    if (job) {
      jobId = job.id
      jobType = job.serviceType
      technicianId = job.technicianId
    }
  }

  const status = input.status as InvoiceStatus
  const number = await nextNumber(companyId, 'INV')

  const invoice = await prisma.invoice.create({
    data: {
      companyId,
      number,
      customerId: customer.id,
      jobId,
      jobType,
      technicianId,
      amount,
      issuedAt: issued!,
      dueAt: due!,
      paidAt: status === 'PAID' ? new Date() : null,
      status,
      // Anything raised after the books were imported is queued for the next
      // sync, exactly like a seeded draft.
      qbStatus: 'PENDING',
      demoCreated: true,
    },
  })

  revalidatePath('/dashboard', 'layout')
  return { ok: true, created: { id: invoice.id, label: `${invoice.number} — ${customer.name}` } }
}

export async function createCustomer(input: NewCustomerInput): Promise<SaveResult> {
  return guard(() => createCustomerImpl(input))
}

export async function createTechnician(input: NewTechnicianInput): Promise<SaveResult> {
  return guard(() => createTechnicianImpl(input))
}

export async function createJob(input: NewJobInput): Promise<SaveResult> {
  return guard(() => createJobImpl(input))
}

export async function createInvoice(input: NewInvoiceInput): Promise<SaveResult> {
  return guard(() => createInvoiceImpl(input))
}
