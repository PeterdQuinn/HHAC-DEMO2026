'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Plus } from 'lucide-react'
import FormModal, { TextField, SelectField } from '@/components/forms/FormModal'
import { createCustomer } from '@/app/actions/records'

const EMPTY = { name: '', phone: '', email: '', address: '', membership: 'standard' }

export default function AddCustomerButton() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [success, setSuccess] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const set = (key: keyof typeof EMPTY) => (e: { target: { value: string } }) =>
    setForm(f => ({ ...f, [key]: e.target.value }))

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
      const res = await createCustomer(form)
      if (!res.ok) {
        setErrors(res.errors ?? {})
        return
      }
      setSuccess(`${res.created?.label} is on your customer list.`)
      router.refresh()
    })
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 px-5 py-3 rounded-xl transition-colors min-h-[44px] whitespace-nowrap"
      >
        <Plus size={14} /> Add Customer
      </button>

      <FormModal
        open={open}
        title="Add a customer"
        description="Goes straight onto your customer list."
        submitLabel="Save customer"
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
          placeholder="Maria Alvarez"
        />
        <TextField
          label="Phone"
          required
          type="tel"
          value={form.phone}
          onChange={set('phone')}
          error={errors.phone}
          placeholder="(602) 555-0142"
        />
        <TextField
          label="Email"
          type="email"
          value={form.email}
          onChange={set('email')}
          error={errors.email}
          placeholder="maria@example.com"
        />
        <TextField
          label="Address"
          hint="Street, city — used on the job ticket."
          value={form.address}
          onChange={set('address')}
          error={errors.address}
          placeholder="1820 E Osborn Rd, Phoenix"
        />
        <SelectField
          label="Membership"
          required
          hint="Members are on a service plan and get priority scheduling."
          value={form.membership}
          onChange={set('membership')}
          error={errors.membership}
        >
          <option value="standard">Standard customer</option>
          <option value="member">Service plan member</option>
        </SelectField>
      </FormModal>
    </>
  )
}
