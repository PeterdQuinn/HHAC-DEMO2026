'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Plus } from 'lucide-react'
import FormModal, { TextField, TextAreaField, SelectField } from '@/components/forms/FormModal'
import { createJob } from '@/app/actions/records'

const CATEGORIES = [
  { value: 'REPAIR', label: 'Repair' },
  { value: 'INSTALL', label: 'New Install' },
  { value: 'MAINTENANCE', label: 'Maintenance' },
  { value: 'EMERGENCY', label: 'Emergency' },
]

const NEW_CUSTOMER = '__new__'

interface Props {
  customers: { id: string; name: string }[]
  technicians: { id: string; name: string }[]
  /** The day the dispatch board is showing, so a new job lands on it. */
  defaultDate: string
}

export default function NewJobButton({ customers, technicians, defaultDate }: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [success, setSuccess] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const empty = {
    customerChoice: '',
    newCustomerName: '',
    newCustomerPhone: '',
    serviceType: '',
    category: 'REPAIR',
    address: '',
    date: defaultDate,
    time: '09:00',
    technicianId: '',
    amount: '',
    notes: '',
  }
  const [form, setForm] = useState(empty)
  const addingCustomer = form.customerChoice === NEW_CUSTOMER

  const set = (key: keyof typeof empty) => (e: { target: { value: string } }) =>
    setForm(f => ({ ...f, [key]: e.target.value }))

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
      const res = await createJob({
        customerId: addingCustomer ? '' : form.customerChoice,
        newCustomerName: addingCustomer ? form.newCustomerName : '',
        newCustomerPhone: addingCustomer ? form.newCustomerPhone : '',
        serviceType: form.serviceType,
        category: form.category,
        address: form.address,
        date: form.date,
        time: form.time,
        technicianId: form.technicianId,
        amount: form.amount,
        notes: form.notes,
      })
      if (!res.ok) {
        setErrors(res.errors ?? {})
        return
      }
      setSuccess(
        form.technicianId
          ? `${res.created?.label} is on the board, assigned and ready to go.`
          : `${res.created?.label} is waiting for a technician in the dispatch queue.`,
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
        <Plus size={14} /> New Job
      </button>

      <FormModal
        open={open}
        title="Book a job"
        description="Leave the technician blank to drop it in the dispatch queue."
        submitLabel="Save job"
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
          value={form.customerChoice}
          onChange={set('customerChoice')}
          error={errors.customerId}
        >
          <option value="">Pick a customer…</option>
          <option value={NEW_CUSTOMER}>+ Add a new customer</option>
          {customers.map(c => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </SelectField>

        {addingCustomer && (
          <div className="rounded-xl border border-gray-150 bg-gray-50 p-4 space-y-4" style={{ borderColor: '#E9E8E4' }}>
            <TextField
              label="New customer’s name"
              required
              value={form.newCustomerName}
              onChange={set('newCustomerName')}
              error={errors.customerId}
              placeholder="Maria Alvarez"
            />
            <TextField
              label="Their phone"
              required
              type="tel"
              value={form.newCustomerPhone}
              onChange={set('newCustomerPhone')}
              error={errors.newCustomerPhone}
              placeholder="(602) 555-0142"
            />
          </div>
        )}

        <TextField
          label="What's the job?"
          required
          hint="How it reads on the board — e.g. AC Tune-Up, Furnace Repair."
          value={form.serviceType}
          onChange={set('serviceType')}
          error={errors.serviceType}
          placeholder="AC Tune-Up"
        />

        <SelectField label="Type of work" required value={form.category} onChange={set('category')} error={errors.category}>
          {CATEGORIES.map(c => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </SelectField>

        <TextField
          label="Address"
          value={form.address}
          onChange={set('address')}
          error={errors.address}
          placeholder="1820 E Osborn Rd, Phoenix"
        />

        <div className="grid grid-cols-2 gap-3">
          <TextField label="Date" required type="date" value={form.date} onChange={set('date')} error={errors.date} />
          <TextField label="Time" required type="time" value={form.time} onChange={set('time')} error={errors.time} />
        </div>

        <SelectField
          label="Technician"
          hint="No pick means it waits in the queue for dispatch."
          value={form.technicianId}
          onChange={set('technicianId')}
          error={errors.technicianId}
        >
          <option value="">Leave unassigned — send to the queue</option>
          {technicians.map(t => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </SelectField>

        <TextField
          label="Amount"
          hint="What the job is expected to bill. Leave blank if you don't know yet."
          type="number"
          min="0"
          step="1"
          inputMode="decimal"
          value={form.amount}
          onChange={set('amount')}
          error={errors.amount}
          placeholder="450"
        />

        <TextAreaField
          label="Notes for the tech"
          value={form.notes}
          onChange={set('notes')}
          error={errors.notes}
          placeholder="Gate code 1122. Dog in the yard."
        />
      </FormModal>
    </>
  )
}
