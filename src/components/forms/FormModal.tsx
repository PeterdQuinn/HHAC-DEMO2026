'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { X, Check, Loader2, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * The shell every "add a record" form sits in.
 *
 * Same visual language as the technician profile panel: full-screen sheet on a
 * phone, centred card from `sm` up, Escape closes, background doesn't scroll.
 * Inputs are deliberately large — this gets used on a tablet in a truck.
 */

export const INPUT_CLASS =
  'w-full text-base sm:text-sm border border-gray-300 rounded-xl px-3.5 py-3 bg-white text-gray-900 ' +
  'placeholder-gray-500 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 ' +
  'disabled:opacity-50 min-h-[44px]'

function Label({ label, hint, required }: { label: string; hint?: string; required?: boolean }) {
  return (
    <span className="block mb-1.5">
      <span className="text-sm font-semibold text-gray-900">
        {label}
        {!required && <span className="font-normal text-gray-500"> (optional)</span>}
      </span>
      {hint && <span className="block text-xs text-gray-500 mt-0.5">{hint}</span>}
    </span>
  )
}

function FieldError({ error }: { error?: string }) {
  if (!error) return null
  return (
    <span className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-red-700">
      <AlertCircle size={13} className="mt-0.5 flex-shrink-0" />
      {error}
    </span>
  )
}

interface BaseFieldProps {
  label: string
  hint?: string
  required?: boolean
  error?: string
}

export function TextField({
  label,
  hint,
  required,
  error,
  ...props
}: BaseFieldProps & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <Label label={label} hint={hint} required={required} />
      <input {...props} className={cn(INPUT_CLASS, error && 'border-red-400')} />
      <FieldError error={error} />
    </label>
  )
}

export function TextAreaField({
  label,
  hint,
  required,
  error,
  ...props
}: BaseFieldProps & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <label className="block">
      <Label label={label} hint={hint} required={required} />
      <textarea {...props} rows={3} className={cn(INPUT_CLASS, error && 'border-red-400')} />
      <FieldError error={error} />
    </label>
  )
}

export function SelectField({
  label,
  hint,
  required,
  error,
  children,
  ...props
}: BaseFieldProps & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <label className="block">
      <Label label={label} hint={hint} required={required} />
      <select {...props} className={cn(INPUT_CLASS, error && 'border-red-400')}>
        {children}
      </select>
      <FieldError error={error} />
    </label>
  )
}

/** Multi-pick chips — used for a technician's specialties. */
export function ChipPicker({
  label,
  hint,
  required,
  error,
  options,
  selected,
  onToggle,
  disabled,
}: BaseFieldProps & {
  options: string[]
  selected: string[]
  onToggle: (value: string) => void
  disabled?: boolean
}) {
  return (
    <div>
      <Label label={label} hint={hint} required={required} />
      <div className="flex flex-wrap gap-2">
        {options.map(option => {
          const on = selected.includes(option)
          return (
            <button
              key={option}
              type="button"
              disabled={disabled}
              onClick={() => onToggle(option)}
              aria-pressed={on}
              className={cn(
                'px-3.5 py-2.5 rounded-xl text-sm font-medium border transition-colors min-h-[44px]',
                on
                  ? 'bg-brand-600 text-white border-brand-600'
                  : 'bg-white text-gray-700 border-gray-300 hover:border-gray-400',
              )}
            >
              {on && <Check size={13} className="inline mr-1.5 -mt-0.5" />}
              {option}
            </button>
          )
        })}
      </div>
      <FieldError error={error} />
    </div>
  )
}

interface FormModalProps {
  open: boolean
  title: string
  description?: string
  /** Label for the save button, e.g. "Save customer". */
  submitLabel: string
  pending: boolean
  /** Set once the record is saved; shows the confirmation panel. */
  success: string | null
  /** Anything that went wrong that isn't tied to one field. */
  formError?: string | null
  onSubmit: () => void
  onClose: () => void
  onAddAnother: () => void
  children: ReactNode
}

export default function FormModal({
  open,
  title,
  description,
  submitLabel,
  pending,
  success,
  formError,
  onSubmit,
  onClose,
  onAddAnother,
  children,
}: FormModalProps) {
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    panel.current?.focus()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-gray-900/40 p-0 sm:p-6 backdrop-blur-[2px]"
      onClick={e => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="w-full max-w-lg bg-white sm:rounded-2xl border border-gray-100 shadow-xl outline-none my-0 sm:my-4 animate-fade-in"
      >
        <div className="px-5 py-4 border-b border-gray-100 flex items-start gap-3 sticky top-0 bg-white sm:rounded-t-2xl z-10">
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
            {description && <p className="text-sm text-gray-600 mt-0.5">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex items-center justify-center w-11 h-11 rounded-xl text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors flex-shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        {success ? (
          <div className="p-5">
            <div className="flex items-start gap-3 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                <Check size={18} className="text-emerald-700" />
              </div>
              <div>
                <p className="font-semibold text-emerald-900">Saved.</p>
                <p className="text-sm text-emerald-800 mt-0.5">{success}</p>
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <button
                type="button"
                onClick={onAddAnother}
                className="flex-1 text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 px-4 py-3 rounded-xl transition-colors min-h-[44px]"
              >
                Add another
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 px-4 py-3 rounded-xl transition-colors min-h-[44px]"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={e => {
              e.preventDefault()
              onSubmit()
            }}
          >
            <div className="p-5 space-y-4">
              {formError && (
                <div className="flex items-start gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                  <AlertCircle size={15} className="mt-0.5 flex-shrink-0" />
                  {formError}
                </div>
              )}
              {children}
            </div>

            <div className="px-5 py-4 border-t border-gray-100 flex gap-2 sticky bottom-0 bg-white sm:rounded-b-2xl">
              <button
                type="button"
                onClick={onClose}
                disabled={pending}
                className="flex-1 text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 px-4 py-3 rounded-xl transition-colors min-h-[44px] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={pending}
                className="flex-1 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 px-4 py-3 rounded-xl transition-colors min-h-[44px] disabled:opacity-60"
              >
                {pending && <Loader2 size={15} className="animate-spin" />}
                {pending ? 'Saving…' : submitLabel}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
