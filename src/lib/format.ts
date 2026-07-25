import type { Prisma } from '@prisma/client'
import type {
  JobStatus,
  TechStatus,
  InvoiceStatus,
  QBStatus,
  QuoteStatus,
  PaymentMethod,
  ServiceCategory,
} from '@prisma/client'

/**
 * Boundary between Prisma rows and the UI.
 *
 * Two jobs: turn Decimal columns into plain numbers (Decimal instances can't
 * cross the server/client component boundary), and turn SCREAMING_CASE enums
 * into the lowercase display strings the Badge components already speak.
 */

/** Decimal | number | null → number. */
export function num(value: Prisma.Decimal | number | null | undefined): number {
  if (value == null) return 0
  return typeof value === 'number' ? value : value.toNumber()
}

// --- status strings ---------------------------------------------------------

export type JobStatusLabel =
  | 'pending' | 'dispatched' | 'en-route' | 'in-progress' | 'completed' | 'cancelled'
export type TechStatusLabel = 'available' | 'on-job' | 'en-route' | 'off-duty'
export type InvoiceStatusLabel = 'draft' | 'sent' | 'paid' | 'overdue'
export type QBStatusLabel = 'synced' | 'pending' | 'error'
export type QuoteStatusLabel = 'draft' | 'sent' | 'accepted' | 'declined' | 'expired'

const jobStatusLabels: Record<JobStatus, JobStatusLabel> = {
  PENDING: 'pending',
  DISPATCHED: 'dispatched',
  EN_ROUTE: 'en-route',
  IN_PROGRESS: 'in-progress',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
}

const techStatusLabels: Record<TechStatus, TechStatusLabel> = {
  AVAILABLE: 'available',
  ON_JOB: 'on-job',
  EN_ROUTE: 'en-route',
  OFF_DUTY: 'off-duty',
}

const invoiceStatusLabels: Record<InvoiceStatus, InvoiceStatusLabel> = {
  DRAFT: 'draft',
  SENT: 'sent',
  PAID: 'paid',
  OVERDUE: 'overdue',
}

const qbStatusLabels: Record<QBStatus, QBStatusLabel> = {
  SYNCED: 'synced',
  PENDING: 'pending',
  ERROR: 'error',
}

const quoteStatusLabels: Record<QuoteStatus, QuoteStatusLabel> = {
  DRAFT: 'draft',
  SENT: 'sent',
  ACCEPTED: 'accepted',
  DECLINED: 'declined',
  EXPIRED: 'expired',
}

const categoryLabels: Record<ServiceCategory, string> = {
  REPAIR: 'Repair',
  INSTALL: 'Install',
  MAINTENANCE: 'Maintenance',
  EMERGENCY: 'Emergency',
}

const paymentMethodLabels: Record<PaymentMethod, string> = {
  CARD: 'Card',
  CHECK: 'Check',
  ACH: 'ACH',
  CASH: 'Cash',
  FINANCING: 'Financing',
}

export const jobStatusLabel = (s: JobStatus): JobStatusLabel => jobStatusLabels[s]
export const techStatusLabel = (s: TechStatus): TechStatusLabel => techStatusLabels[s]
export const invoiceStatusLabel = (s: InvoiceStatus): InvoiceStatusLabel => invoiceStatusLabels[s]
export const qbStatusLabel = (s: QBStatus): QBStatusLabel => qbStatusLabels[s]
export const quoteStatusLabel = (s: QuoteStatus): QuoteStatusLabel => quoteStatusLabels[s]
export const categoryLabel = (c: ServiceCategory): string => categoryLabels[c]
export const paymentMethodLabel = (m: PaymentMethod): string => paymentMethodLabels[m]

/** Fixed order + colors so category charts stay consistent across pages. */
export const CATEGORY_ORDER: ServiceCategory[] = ['REPAIR', 'INSTALL', 'MAINTENANCE', 'EMERGENCY']

export const CATEGORY_COLORS: Record<ServiceCategory, string> = {
  REPAIR: '#3B82F6',
  INSTALL: '#10B981',
  MAINTENANCE: '#8B5CF6',
  EMERGENCY: '#EF4444',
}

// --- dates ------------------------------------------------------------------

export function formatDate(d: Date | string | null | undefined): string {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export function formatDateShort(d: Date | string | null | undefined): string {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
}

/** "2025-10" → "October 2025". Used by the monthly report drill-down. */
export function monthKeyToLabel(key: string): string {
  const [year, month] = key.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export function monthKeyToShortLabel(key: string): string {
  const [year, month] = key.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString('en-US', {
    month: 'short',
    timeZone: 'UTC',
  })
}

/** Date → "2025-10", always in UTC so month bucketing can't drift by timezone. */
export function toMonthKey(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

/** Inclusive start / exclusive end of a "2025-10" month, in UTC. */
export function monthRange(key: string): { start: Date; end: Date } {
  const [year, month] = key.split('-').map(Number)
  return {
    start: new Date(Date.UTC(year, month - 1, 1)),
    end: new Date(Date.UTC(year, month, 1)),
  }
}

export function isValidMonthKey(key: string): boolean {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(key)) return false
  const [year] = key.split('-').map(Number)
  return year >= 2000 && year <= 2100
}

/** "3 minutes ago" / "just now" — powers the QuickBooks last-synced line. */
export function relativeTime(d: Date | string | null | undefined): string {
  if (!d) return 'never'
  const diffMs = Date.now() - new Date(d).getTime()
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'just now'
  if (mins === 1) return '1 minute ago'
  if (mins < 60) return `${mins} minutes ago`
  const hours = Math.floor(mins / 60)
  if (hours === 1) return '1 hour ago'
  if (hours < 24) return `${hours} hours ago`
  const days = Math.floor(hours / 24)
  return days === 1 ? '1 day ago' : `${days} days ago`
}
