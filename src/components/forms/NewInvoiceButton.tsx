'use client'

import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Plus } from 'lucide-react'
import FormModal, { TextField, SelectField } from '@/components/forms/FormModal'
import { createInvoice } from '@/app/actions/records'

const STATUSES = [
  { value: 'SENT', label: 'Sent — waiting on payment' },
  { value: 'DRAFT', label: 'Draft — not sent yet' },
  { value: 'PAID', label: 'Paid — money is in' },
  { value: 'OVERDUE', label: 'Overdue — past due and chasing' },
]

export interface InvoiceableJob {
  id: string
  customerId: string
  number: string
  serviceType: string
  amount: number
}

interface Props {
  customers: { id: string; name: string }[]
  /** Jobs with no invoice on them yet, for the optional link. */
  jobs: InvoiceableJob[]
  /** Today, and today + 15 days — the usual issue and due dates. */
  defaultIssuedAt: string
  defaultDueAt: string
}

export default function NewInvoiceButton({ customers, jobs, defaultIssuedAt, defaultDueAt }: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [success, setSuccess] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const empty = {
    customerId: '',
    jobId: '',
    amount: '',
    issuedAt: defaultIssuedAt,
    dueAt: defaultDueAt,
    status: 'SENT',
  }
  const [form, setForm] = useState(empty)

  // Only offer jobs belonging to the chosen customer — anything else would be
  // a mis-billed invoice.
  const jobsForCustomer = useMemo(
    () => jobs.filter(j => j.customerId === form.customerId),
    [jobs, form.customerId],
  )

  const set = (key: keyof typeof empty) => (e: { target: { value: string } }) =>
    setForm(f => ({ ...f, [key]: e.target.value }))

  /** Picking a job fills the amount in, so the usual case is two taps. */
  const pickJob = (e: { target: { value: string } }) => {
    const job = jobs.find(j => j.id === e.target.value)
    setForm(f => ({
      ...f,
      jobId: e.target.value,
      amount: job && job.amount > 0 && f.amount === '' ? String(job.amount) : f.amount,
    }))
  }

  const pickCustomer = (e: { target: { value: string } }) =>
    setForm(f => ({ ...f, customerId: e.target.value, jobId: '' }))

  const reset = () => {
    setForm(empty)
    setErrors({})
    setSuccess(null)
  }

  const close = () => {
    setOpen(false)
    reset()
    router.refresh()
  }

  const submit = () => {
    setErrors({})
    startTransition(async () => {
      const res = await createInvoice(form)
      if (!res.ok) {
        setErrors(res.errors ?? {})
        return
      }
      setSuccess(
        form.status === 'PAID'
          ? `${res.created?.label} is recorded as paid.`
          : `${res.created?.label} is on the books and counted in what you're owed.`,
      )
      router.refresh()
    })
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 px-5 py-3 rounded-xl transition-colors min-h-[44px] whitespace-nowrap"
      >
        <Plus size={14} /> New Invoice
      </button>

      <FormModal
        open={open}
        title="Raise an invoice"
        description="Unpaid invoices roll straight into what you're owed."
        submitLabel="Save invoice"
        pending={pending}
        success={success}
        formError={errors._form ?? null}
        onSubmit={submit}
        onClose={close}
        onAddAnother={reset}
      >
        <SelectField
          label="Customer"
          required
          value={form.customerId}
          onChange={pickCustomer}
          error={errors.customerId}
        >
          <option value="">Pick a customer…</option>
          {customers.map(c => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </SelectField>

        <SelectField
          label="Job this is for"
          hint={
            form.customerId
              ? 'Links the invoice to the work and fills in the amount.'
              : 'Pick a customer first to see their jobs.'
          }
          value={form.jobId}
          onChange={pickJob}
          disabled={!form.customerId}
          error={errors.jobId}
        >
          <option value="">
            {form.customerId && jobsForCustomer.length === 0
              ? 'No uninvoiced jobs for this customer'
              : 'Not tied to a specific job'}
          </option>
          {jobsForCustomer.map(j => (
            <option key={j.id} value={j.id}>
              {j.number} — {j.serviceType}
              {j.amount > 0 ? ` · $${j.amount.toLocaleString()}` : ''}
            </option>
          ))}
        </SelectField>

        <TextField
          label="Amount"
          required
          type="number"
          min="1"
          step="1"
          inputMode="decimal"
          value={form.amount}
          onChange={set('amount')}
          error={errors.amount}
          placeholder="450"
        />

        <div className="grid grid-cols-2 gap-3">
          <TextField
            label="Issued"
            required
            type="date"
            value={form.issuedAt}
            onChange={set('issuedAt')}
            error={errors.issuedAt}
          />
          <TextField
            label="Due"
            required
            type="date"
            value={form.dueAt}
            onChange={set('dueAt')}
            error={errors.dueAt}
          />
        </div>

        <SelectField label="Status" required value={form.status} onChange={set('status')} error={errors.status}>
          {STATUSES.map(s => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </SelectField>
      </FormModal>
    </>
  )
}
