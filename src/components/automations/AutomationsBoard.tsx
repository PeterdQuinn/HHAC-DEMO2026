'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  AlarmClock, CalendarClock, FileClock, Leaf, PhoneMissed, Star, ThermometerSun, UserPlus,
  Workflow, type LucideIcon,
} from 'lucide-react'
import Badge from '@/components/ui/Badge'
import { cn } from '@/lib/utils'
import { AUTOMATION_GROUPS, type AutomationIcon, type AutomationSetting } from '@/lib/automations'
import type { AutomationView } from '@/lib/queries/automations'
import { setAutomationEnabled, setAutomationSetting } from '@/app/actions/automations'

const ICONS: Record<AutomationIcon, LucideIcon> = {
  AlarmClock,
  Star,
  FileClock,
  PhoneMissed,
  CalendarClock,
  Leaf,
  ThermometerSun,
  UserPlus,
}

export interface AutomationsWeather {
  temperatureF: number
  city: string
}

interface Props {
  automations: AutomationView[]
  /** Real current conditions, so the heat-advisory card can say where it stands. */
  weather: AutomationsWeather
}

/** Switch position and setting value, keyed by automation. */
type LocalState = Record<string, { enabled: boolean; settingValue: number | null }>

const toLocalState = (automations: AutomationView[]): LocalState =>
  Object.fromEntries(
    automations.map(a => [a.key, { enabled: a.enabled, settingValue: a.settingValue }]),
  )

export default function AutomationsBoard({ automations, weather }: Props) {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const [local, setLocal] = useState<LocalState>(() => toLocalState(automations))

  // The switch flips instantly and the save happens behind it. When the server
  // sends fresh rows back — after our own save, or after "Reset demo state"
  // rewrites every switch — those become the truth again.
  const [seen, setSeen] = useState(automations)
  if (seen !== automations) {
    setSeen(automations)
    setLocal(toLocalState(automations))
  }

  const rows = automations.map(a => ({ ...a, ...local[a.key] }))
  const active = rows.filter(a => a.enabled)
  const handledThisMonth = active.reduce((sum, a) => sum + a.stat.value, 0)

  const toggle = (key: string, enabled: boolean) => {
    setLocal(s => ({ ...s, [key]: { ...s[key], enabled } }))
    startTransition(async () => {
      await setAutomationEnabled(key, enabled)
      router.refresh()
    })
  }

  const changeSetting = (key: string, value: number) => {
    setLocal(s => ({ ...s, [key]: { ...s[key], settingValue: value } }))
    startTransition(async () => {
      await setAutomationSetting(key, value)
      router.refresh()
    })
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header — what this page is, in the owner's words */}
      <div className="bg-brand-600 text-white rounded-2xl px-5 py-5 sm:px-6 sm:py-6">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
            <Workflow size={20} className="text-white" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-semibold leading-snug">
              Put your busywork on autopilot.
            </h2>
            <p className="text-brand-50 text-sm mt-1.5 leading-relaxed">
              These run in the background so you don&apos;t have to remember them. Switch any one on
              or off — it takes effect right away.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mt-5">
          <div className="bg-white/15 rounded-xl px-4 py-3">
            <p className="text-2xl font-semibold leading-none">
              {active.length} of {rows.length}
            </p>
            <p className="text-brand-50 text-xs mt-1.5">switched on right now</p>
          </div>
          <div className="bg-white/15 rounded-xl px-4 py-3">
            <p className="text-2xl font-semibold leading-none">{handledThisMonth.toLocaleString()}</p>
            <p className="text-brand-50 text-xs mt-1.5">things handled for you this month</p>
          </div>
        </div>
      </div>

      {/* One section per group */}
      {AUTOMATION_GROUPS.map(group => {
        const inGroup = rows.filter(a => a.group === group)
        if (inGroup.length === 0) return null
        const onCount = inGroup.filter(a => a.enabled).length

        return (
          <section key={group}>
            <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
              <h3 className="text-lg font-semibold text-gray-900">{group}</h3>
              <Badge variant={onCount > 0 ? 'green' : 'gray'} dot className="flex-shrink-0">
                {onCount} of {inGroup.length} on
              </Badge>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {inGroup.map(automation => (
                <AutomationCard
                  key={automation.key}
                  automation={automation}
                  weather={weather}
                  onToggle={enabled => toggle(automation.key, enabled)}
                  onSettingChange={value => changeSetting(automation.key, value)}
                />
              ))}
            </div>
          </section>
        )
      })}

      {/* Says plainly what the numbers are, so nothing on the page oversells */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5 flex items-start gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center flex-shrink-0">
          <Workflow size={19} className="text-brand-600" />
        </div>
        <div>
          <p className="font-semibold text-gray-900">Every one of these is built into your platform.</p>
          <p className="text-sm text-gray-600 mt-1 leading-relaxed">
            The counts are this month&apos;s totals from your dashboard data. Flipping a switch here
            saves the setting — it doesn&apos;t send anything on its own.
          </p>
        </div>
      </div>
    </div>
  )
}

interface CardProps {
  automation: AutomationView & { enabled: boolean; settingValue: number | null }
  weather: AutomationsWeather
  onToggle: (enabled: boolean) => void
  onSettingChange: (value: number) => void
}

function AutomationCard({ automation, weather, onToggle, onSettingChange }: CardProps) {
  const Icon = ICONS[automation.icon]
  const { enabled, setting, settingValue } = automation

  return (
    <div
      className={cn(
        'bg-white rounded-2xl border p-5 flex flex-col transition-all duration-200',
        enabled ? 'border-gray-100 hover:border-gray-200 hover:shadow-sm' : 'border-gray-100',
      )}
    >
      <div className="flex items-start gap-3.5">
        <div
          className={cn(
            'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors',
            enabled ? 'bg-emerald-50' : 'bg-gray-100',
          )}
        >
          <Icon size={19} className={enabled ? 'text-emerald-700' : 'text-gray-500'} />
        </div>

        <div className="min-w-0 flex-1">
          <p className="font-semibold text-gray-900">{automation.name}</p>
          <p className="text-sm text-gray-600 mt-1 leading-relaxed">{automation.blurb}</p>
        </div>

        <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
          <Switch
            checked={enabled}
            onChange={() => onToggle(!enabled)}
            label={`Turn ${automation.name} ${enabled ? 'off' : 'on'}`}
          />
          <Badge variant={enabled ? 'green' : 'gray'} dot>
            {enabled ? 'On' : 'Off'}
          </Badge>
        </div>
      </div>

      {/* Alive-but-honest: a tally of work already done, never a live-fire claim */}
      <div
        className={cn(
          'mt-4 rounded-xl px-4 py-3 border',
          enabled ? 'bg-emerald-50/60 border-emerald-100' : 'bg-gray-50 border-gray-100',
        )}
      >
        {enabled ? (
          <>
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="text-2xl font-semibold text-gray-900 leading-none">
                {automation.stat.value.toLocaleString()}
              </span>
              <span className="text-sm text-gray-600">{automation.stat.label}</span>
            </div>
            <p className="text-xs text-gray-500 mt-1.5">Last run {automation.lastRunLabel}</p>
          </>
        ) : (
          <p className="text-sm text-gray-600 leading-relaxed">{automation.idleNote}</p>
        )}
      </div>

      {setting && settingValue !== null && (
        <SettingRow
          setting={setting}
          value={settingValue}
          muted={!enabled}
          label={`${automation.name} — ${setting.label}`}
          onChange={onSettingChange}
        />
      )}

      {automation.key === 'heat-advisory-priority' && settingValue !== null && (
        <p
          className={cn(
            'text-xs mt-3 rounded-lg px-3 py-2 border leading-relaxed',
            weather.temperatureF >= settingValue
              ? 'text-amber-700 bg-amber-50 border-amber-200'
              : 'text-gray-600 bg-gray-50 border-gray-100',
          )}
        >
          It&apos;s {weather.temperatureF}° in {weather.city} right now —{' '}
          {weather.temperatureF >= settingValue
            ? `above your ${settingValue}° line.`
            : `below your ${settingValue}° line.`}
        </p>
      )}
    </div>
  )
}

interface SettingRowProps {
  setting: AutomationSetting
  value: number
  muted: boolean
  label: string
  onChange: (value: number) => void
}

/** "Remind after [30 ▾] days past due" — one number, native picker, big tap target. */
function SettingRow({ setting, value, muted, label, onChange }: SettingRowProps) {
  const degrees = setting.unit === '°'
  const trailing = [degrees ? '' : setting.unit, setting.suffix ?? ''].filter(Boolean).join(' ')

  return (
    <div
      className={cn(
        'mt-3 pt-3 border-t border-gray-50 flex items-center gap-2 flex-wrap text-sm',
        muted ? 'text-gray-500' : 'text-gray-700',
      )}
    >
      <span>{setting.label}</span>
      <select
        aria-label={label}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="min-h-[44px] rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-900 focus:outline-none focus:border-brand-600"
      >
        {setting.options.map(option => (
          <option key={option} value={option}>
            {option}
            {degrees ? '°' : ''}
          </option>
        ))}
      </select>
      {trailing && <span>{trailing}</span>}
    </div>
  )
}

interface SwitchProps {
  checked: boolean
  onChange: () => void
  label: string
}

function Switch({ checked, onChange, label }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className="flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl -mr-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
    >
      <span
        className={cn(
          'relative w-12 h-7 rounded-full border transition-colors duration-200',
          checked ? 'bg-emerald-500 border-emerald-500' : 'bg-gray-200 border-gray-300',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 left-0.5 w-[1.375rem] h-[1.375rem] rounded-full bg-white shadow-sm transition-transform duration-200',
            checked && 'translate-x-5',
          )}
        />
      </span>
    </button>
  )
}
