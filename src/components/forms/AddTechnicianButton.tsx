'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Plus } from 'lucide-react'
import FormModal, { TextField, SelectField, ChipPicker } from '@/components/forms/FormModal'
import { createTechnician } from '@/app/actions/records'

/** The work types the rest of the demo speaks in. */
const SPECIALTIES = [
  'AC Tune-Up',
  'Furnace Repair',
  'New Install',
  'Duct Cleaning',
  'Maintenance',
  'Emergency',
  'Inspection',
]

const EMPTY = { name: '', phone: '', email: '', status: 'AVAILABLE', specialties: [] as string[] }

export default function AddTechnicianButton() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [success, setSuccess] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const set = (key: 'name' | 'phone' | 'email' | 'status') => (e: { target: { value: string } }) =>
    setForm(f => ({ ...f, [key]: e.target.value }))

  const toggleSpecialty = (value: string) =>
    setForm(f => ({
      ...f,
      specialties: f.specialties.includes(value)
        ? f.specialties.filter(s => s !== value)
        : [...f.specialties, value],
    }))

  const reset = () => {
    setForm(EMPTY)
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
      const res = await createTechnician(form)
      if (!res.ok) {
        setErrors(res.errors ?? {})
        return
      }
      setSuccess(`${res.created?.label} is on the crew and has a lane on the dispatch board.`)
      router.refresh()
    })
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 px-5 py-3 rounded-xl transition-colors min-h-[44px] whitespace-nowrap"
      >
        <Plus size={14} /> Add Technician
      </button>

      <FormModal
        open={open}
        title="Add a technician"
        description="They'll show up here and get their own lane on the dispatch board."
        submitLabel="Save technician"
        pending={pending}
        success={success}
        formError={errors._form ?? null}
        onSubmit={submit}
        onClose={close}
        onAddAnother={reset}
      >
        <TextField
          label="Name"
          required
          autoFocus
          value={form.name}
          onChange={set('name')}
          error={errors.name}
          placeholder="Luis Ortega"
        />
        <TextField
          label="Phone"
          required
          type="tel"
          value={form.phone}
          onChange={set('phone')}
          error={errors.phone}
          placeholder="(602) 555-9009"
        />
        <TextField
          label="Email"
          type="email"
          value={form.email}
          onChange={set('email')}
          error={errors.email}
          placeholder="luis@example.com"
        />
        <ChipPicker
          label="What work do they handle?"
          required
          hint="Tap all that apply."
          options={SPECIALTIES}
          selected={form.specialties}
          onToggle={toggleSpecialty}
          error={errors.specialties}
          disabled={pending}
        />
        <SelectField
          label="Starting status"
          required
          hint="Available techs can be given work right away."
          value={form.status}
          onChange={set('status')}
          error={errors.status}
        >
          <option value="AVAILABLE">Available — ready for work</option>
          <option value="OFF_DUTY">Off duty — not taking calls yet</option>
        </SelectField>
      </FormModal>
    </>
  )
}
