/**
 * The automations shown on /dashboard/automations.
 *
 * This is content, not behaviour: the name, the one-line "what it does", the
 * seeded tallies and the default position of each switch. What the owner can
 * change — on/off and the one setting — is stored per company in the
 * `automations` table.
 *
 * Written for someone who runs an HVAC company, not for a developer. Deliberately
 * plain data (no icon components, no functions) so a server page can hand the
 * merged rows straight to a client component.
 */

export const AUTOMATION_GROUPS = [
  'Getting Paid',
  'Winning Work',
  'Keeping Customers',
  'Running the Day',
] as const

export type AutomationGroup = (typeof AUTOMATION_GROUPS)[number]

/** Icon per card, by name — resolved to a Lucide component in the UI. */
export type AutomationIcon =
  | 'AlarmClock'
  | 'Star'
  | 'FileClock'
  | 'PhoneMissed'
  | 'CalendarClock'
  | 'Leaf'
  | 'ThermometerSun'
  | 'UserPlus'

export interface AutomationSetting {
  /** Reads as a sentence: "Remind after [30] days past due". */
  label: string
  options: number[]
  defaultValue: number
  /** "days", "seconds", "°" — degrees join without a space. */
  unit: string
  /** Trailing words after the unit, if the sentence needs them. */
  suffix?: string
}

export interface AutomationSpec {
  key: string
  group: AutomationGroup
  name: string
  /** What it does, in the owner's words. One line. */
  blurb: string
  icon: AutomationIcon
  defaultEnabled: boolean
  /** The running tally shown while it's on. A count of work already done — never a claim that something just went out. */
  stat: { value: number; label: string }
  /** How long ago it last ran, in minutes. Rendered as "2 hours ago". */
  lastRunMinutesAgo: number
  /** What the card says instead of the tally when the switch is off. */
  idleNote: string
  setting?: AutomationSetting
}

export const AUTOMATIONS: AutomationSpec[] = [
  // --- Getting Paid --------------------------------------------------------
  {
    key: 'overdue-invoice-reminder',
    group: 'Getting Paid',
    name: 'Overdue invoice reminder',
    blurb: 'Automatically text customers when an invoice passes 30 days.',
    icon: 'AlarmClock',
    defaultEnabled: true,
    stat: { value: 47, label: 'reminders sent this month' },
    lastRunMinutesAgo: 135,
    idleNote: 'Off — overdue invoices sit until somebody chases them by hand.',
    setting: { label: 'Remind after', options: [15, 30, 45, 60], defaultValue: 30, unit: 'days', suffix: 'past due' },
  },
  {
    key: 'payment-thank-you',
    group: 'Getting Paid',
    name: 'Thank-you + review request',
    blurb: 'Ask for a Google review the moment they pay.',
    icon: 'Star',
    defaultEnabled: true,
    stat: { value: 38, label: 'review requests sent this month' },
    lastRunMinutesAgo: 42,
    idleNote: 'Off — paid customers get no thank-you and no review ask.',
  },

  // --- Winning Work --------------------------------------------------------
  {
    key: 'unsold-quote-followup',
    group: 'Winning Work',
    name: 'Unsold quote follow-up',
    blurb: "Nudge customers who got a quote but haven't booked, after 3 days.",
    icon: 'FileClock',
    defaultEnabled: true,
    stat: { value: 22, label: 'follow-ups sent this month' },
    lastRunMinutesAgo: 310,
    idleNote: 'Off — open quotes go quiet unless someone calls back.',
    setting: { label: 'Follow up after', options: [2, 3, 5, 7], defaultValue: 3, unit: 'days', suffix: 'with no answer' },
  },
  {
    key: 'missed-call-text-back',
    group: 'Winning Work',
    name: 'Missed call → auto text-back',
    blurb: 'Text every missed caller a booking link within 60 seconds.',
    icon: 'PhoneMissed',
    defaultEnabled: true,
    stat: { value: 19, label: 'missed callers texted this month' },
    lastRunMinutesAgo: 24,
    idleNote: 'Off — a missed call is a lost lead until someone calls them back.',
    setting: { label: 'Text back within', options: [30, 60, 120], defaultValue: 60, unit: 'seconds' },
  },

  // --- Keeping Customers ---------------------------------------------------
  {
    key: 'maintenance-renewal',
    group: 'Keeping Customers',
    name: 'Maintenance agreement renewal',
    blurb: 'Remind customers 30 days before their service plan expires.',
    icon: 'CalendarClock',
    defaultEnabled: true,
    stat: { value: 14, label: 'renewal notices sent this month' },
    lastRunMinutesAgo: 1150,
    idleNote: 'Off — plans can lapse without anybody noticing.',
    setting: { label: 'Remind', options: [15, 30, 45, 60], defaultValue: 30, unit: 'days', suffix: 'before it expires' },
  },
  {
    key: 'seasonal-tuneup',
    group: 'Keeping Customers',
    name: 'Seasonal tune-up reminder',
    blurb: 'Reach out for spring AC / fall heating checkups automatically.',
    icon: 'Leaf',
    defaultEnabled: false,
    stat: { value: 96, label: 'tune-up offers sent this month' },
    lastRunMinutesAgo: 2880,
    idleNote: 'Off — 212 customers are due for a fall heating checkup.',
  },

  // --- Running the Day -----------------------------------------------------
  {
    key: 'heat-advisory-priority',
    group: 'Running the Day',
    name: 'Heat-advisory prioritization',
    blurb: "When it's over 100°, move emergency jobs to the top automatically.",
    icon: 'ThermometerSun',
    defaultEnabled: true,
    stat: { value: 9, label: 'emergencies moved up this month' },
    lastRunMinutesAgo: 175,
    idleNote: 'Off — emergency calls stay in the order they came in, however hot it gets.',
    setting: { label: 'Kick in above', options: [95, 100, 105, 110], defaultValue: 100, unit: '°' },
  },
  {
    key: 'new-lead-auto-assign',
    group: 'Running the Day',
    name: 'New lead auto-assign',
    blurb: 'Send new leads to the next available tech instantly.',
    icon: 'UserPlus',
    defaultEnabled: false,
    stat: { value: 31, label: 'leads assigned this month' },
    lastRunMinutesAgo: 65,
    idleNote: 'Off — new leads wait in the queue until you assign them yourself.',
  },
]

export const automationByKey = (key: string): AutomationSpec | undefined =>
  AUTOMATIONS.find(a => a.key === key)

/** The row every automation starts at — used by the seed and by demo reset. */
export function automationDefaults(spec: AutomationSpec): { enabled: boolean; settingValue: number | null } {
  return { enabled: spec.defaultEnabled, settingValue: spec.setting?.defaultValue ?? null }
}

/** "30 days past due", "60 seconds", "100°". */
export function settingSentence(setting: AutomationSetting, value: number): string {
  const unit = setting.unit === '°' ? '°' : ` ${setting.unit}`
  return `${value}${unit}${setting.suffix ? ` ${setting.suffix}` : ''}`
}
