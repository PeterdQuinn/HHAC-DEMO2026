import Link from 'next/link'
import {
  ArrowRight,
  BarChart3,
  CalendarClock,
  Check,
  FileText,
  HardHat,
  Layers,
  Link2,
  MapPin,
  PhoneMissed,
  Radio,
  Route,
  Smartphone,
  Sprout,
  type LucideIcon,
} from 'lucide-react'
import Badge from '@/components/ui/Badge'

/**
 * The growth story, shown to an owner during a walkthrough.
 *
 * Everything here is written for someone who runs an HVAC company, not for a
 * developer: what the platform does for them today, and what they can add next.
 * Static content on purpose — this page reads the roadmap, never the database.
 */

interface Capability {
  icon: LucideIcon
  title: string
  blurb: string
  /** Where to go and see it working, for the live ones. */
  href?: string
  linkLabel?: string
}

const LIVE_TODAY: Capability[] = [
  {
    icon: Radio,
    title: 'Live dispatch board',
    blurb: 'Move any tech to any job in seconds.',
    href: '/dashboard/dispatch',
    linkLabel: 'Open the board',
  },
  {
    icon: HardHat,
    title: 'Technician performance',
    blurb: "See who's making you money and who needs coaching.",
    href: '/dashboard/technicians',
    linkLabel: 'See your crew',
  },
  {
    icon: Layers,
    title: 'Instant tiered quotes',
    blurb: 'Bronze, Silver and Gold options that close bigger installs.',
    href: '/dashboard/jobs',
    linkLabel: 'Build a quote',
  },
  {
    icon: FileText,
    title: 'Get-paid-faster invoicing',
    blurb: 'See every dollar owed and chase it in one tap.',
    href: '/dashboard/invoices',
    linkLabel: 'See what’s owed',
  },
  {
    icon: PhoneMissed,
    title: 'Missed-call capture',
    blurb: 'Never lose a lead when nobody answers the phone.',
    href: '/dashboard',
    linkLabel: 'See your leads',
  },
  {
    icon: Link2,
    title: 'QuickBooks connected',
    blurb: 'Your real numbers, all in one place.',
    href: '/dashboard/invoices',
    linkLabel: 'Check the sync',
  },
  {
    icon: BarChart3,
    title: 'Full monthly reports',
    blurb: 'Every job, invoice and payment, for any month you pick.',
    href: '/dashboard/reports',
    linkLabel: 'Open reports',
  },
]

interface Phase {
  name: string
  when: string
  items: Capability[]
}

const GROWTH_PATH: Phase[] = [
  {
    name: 'Phase 2',
    when: 'For when you add more trucks and more techs',
    items: [
      {
        icon: Smartphone,
        title: 'Field App for Your Techs',
        blurb:
          "Close quotes, take payment and get signatures right from the customer's driveway.",
      },
      {
        icon: MapPin,
        title: 'Live Truck Tracking (GPS)',
        blurb: 'See where every tech is on a map, in real time.',
      },
    ],
  },
  {
    name: 'Phase 3',
    when: 'For when the volume makes every minute count',
    items: [
      {
        icon: CalendarClock,
        title: 'Smart Scheduling',
        blurb: 'The system books jobs into the best time slots for you, automatically.',
      },
      {
        icon: Route,
        title: 'Route Optimization',
        blurb: "Cut windshield time by ordering each tech's stops for the day.",
      },
    ],
  },
]

export default function GrowsWithYouPage() {
  const upcoming = GROWTH_PATH.reduce((a, p) => a + p.items.length, 0)
  let step = 0

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header — ownership and growth, in the owner's words */}
      <div className="bg-brand-600 text-white rounded-2xl px-5 py-5 sm:px-6 sm:py-6">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
            <Sprout size={20} className="text-white" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-semibold leading-snug">
              Your platform does what you need today — and grows with you.
            </h2>
            <p className="text-brand-50 text-sm mt-1.5 leading-relaxed">
              Add capabilities as your business scales. You own every piece.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mt-5">
          <div className="bg-white/15 rounded-xl px-4 py-3">
            <p className="text-2xl font-semibold leading-none">{LIVE_TODAY.length}</p>
            <p className="text-brand-50 text-xs mt-1.5">working for you right now</p>
          </div>
          <div className="bg-white/15 rounded-xl px-4 py-3">
            <p className="text-2xl font-semibold leading-none">{upcoming}</p>
            <p className="text-brand-50 text-xs mt-1.5">ready to add when you are</p>
          </div>
        </div>
      </div>

      {/* Section 1 — what's live today */}
      <section>
        <div className="flex items-end justify-between gap-3 flex-wrap mb-3">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Running Your Business Today</h3>
            <p className="text-sm text-gray-600 mt-0.5">
              All of this is switched on and included — nothing extra to buy.
            </p>
          </div>
          <Badge variant="green" dot className="flex-shrink-0">
            {LIVE_TODAY.length} included
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {LIVE_TODAY.map(({ icon: Icon, title, blurb, href, linkLabel }) => (
            <div
              key={title}
              className="bg-white rounded-2xl border border-gray-100 p-5 flex flex-col hover:border-gray-200 hover:shadow-sm transition-all duration-200"
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center flex-shrink-0">
                  <Icon size={19} className="text-emerald-700" />
                </div>
                <Badge variant="green" className="flex-shrink-0">
                  <Check size={12} /> Live
                </Badge>
              </div>

              <p className="font-semibold text-gray-900">{title}</p>
              <p className="text-sm text-gray-600 mt-1 leading-relaxed">{blurb}</p>

              {href && (
                <Link
                  href={href}
                  className="mt-3 pt-3 border-t border-gray-50 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:underline"
                >
                  {linkLabel} <ArrowRight size={13} />
                </Link>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Section 2 — the growth path */}
      <section>
        <div className="flex items-end justify-between gap-3 flex-wrap mb-3">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Add As You Grow</h3>
            <p className="text-sm text-gray-600 mt-0.5">
              The next steps you unlock, in the order most shops need them. Add one when it starts
              paying for itself — not before.
            </p>
          </div>
          <Badge variant="orange" dot className="flex-shrink-0">
            Your roadmap
          </Badge>
        </div>

        <div className="space-y-4">
          {GROWTH_PATH.map(phase => (
            <div key={phase.name} className="bg-white rounded-2xl border border-gray-100 p-5">
              <div className="flex items-baseline gap-2.5 flex-wrap mb-4">
                <span className="text-xs font-semibold uppercase tracking-widest text-brand-600">
                  {phase.name}
                </span>
                <span className="text-sm text-gray-600">{phase.when}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {phase.items.map(({ icon: Icon, title, blurb }) => {
                  step += 1
                  return (
                    <div
                      key={title}
                      className="rounded-xl border border-gray-150 bg-gray-50/60 p-4 flex gap-3.5"
                      style={{ borderColor: '#E9E8E4' }}
                    >
                      <div className="flex flex-col items-center gap-2 flex-shrink-0">
                        <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-100 flex items-center justify-center">
                          <Icon size={19} className="text-brand-600" />
                        </div>
                        <span className="text-xs font-semibold text-gray-500">{step}</span>
                      </div>

                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900">{title}</p>
                        <p className="text-sm text-gray-600 mt-1 leading-relaxed">{blurb}</p>
                        <Badge variant="orange" className="mt-2.5">
                          Add when you’re ready
                        </Badge>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Ownership close */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5 flex items-start gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center flex-shrink-0">
          <Check size={19} className="text-brand-600" />
        </div>
        <div>
          <p className="font-semibold text-gray-900">You own every piece.</p>
          <p className="text-sm text-gray-600 mt-1 leading-relaxed">
            You own every piece of this — no monthly subscription, no lock-in. Your customers, your
            pricing, your numbers. Add what you want, when you want, and it&apos;s yours for good.
          </p>
        </div>
      </div>
    </div>
  )
}
