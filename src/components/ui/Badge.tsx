import { cn } from '@/lib/utils'

type Variant = 'green' | 'blue' | 'amber' | 'red' | 'purple' | 'gray' | 'orange'

const variantStyles: Record<Variant, string> = {
  green:  'bg-emerald-50  text-emerald-700 border-emerald-200',
  blue:   'bg-blue-50     text-blue-700    border-blue-200',
  amber:  'bg-amber-50    text-amber-700   border-amber-200',
  red:    'bg-red-50      text-red-700     border-red-200',
  purple: 'bg-violet-50   text-violet-700  border-violet-200',
  gray:   'bg-gray-100    text-gray-600    border-gray-200',
  orange: 'bg-brand-50    text-brand-600   border-brand-200',
}

interface BadgeProps {
  children: React.ReactNode
  variant?: Variant
  className?: string
  dot?: boolean
}

export default function Badge({ children, variant = 'gray', className, dot }: BadgeProps) {
  return (
    <span className={cn(
      'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium border',
      variantStyles[variant],
      className
    )}>
      {dot && (
        <span className={cn('w-1.5 h-1.5 rounded-full', {
          'bg-emerald-500': variant === 'green',
          'bg-blue-500':    variant === 'blue',
          'bg-amber-500':   variant === 'amber',
          'bg-red-500':     variant === 'red',
          'bg-violet-500':  variant === 'purple',
          'bg-gray-400':    variant === 'gray',
          'bg-brand':       variant === 'orange',
        })} />
      )}
      {children}
    </span>
  )
}

export function jobStatusBadge(status: string) {
  switch (status) {
    case 'completed':   return <Badge variant="green"  dot>{status}</Badge>
    case 'in-progress': return <Badge variant="blue"   dot>on site</Badge>
    case 'en-route':    return <Badge variant="orange" dot>en route</Badge>
    // The board calls a dispatched job "assigned"; same state, same badge.
    case 'dispatched':
    case 'assigned':    return <Badge variant="purple" dot>{status}</Badge>
    case 'pending':     return <Badge variant="amber"  dot>{status}</Badge>
    case 'cancelled':   return <Badge variant="gray"   dot>{status}</Badge>
    default:            return <Badge variant="gray">{status}</Badge>
  }
}

export function techStatusBadge(status: string) {
  switch (status) {
    case 'on-job':    return <Badge variant="blue"   dot>on job</Badge>
    case 'en-route':  return <Badge variant="purple" dot>en route</Badge>
    case 'available': return <Badge variant="green"  dot>available</Badge>
    case 'off-duty':  return <Badge variant="gray"   dot>off duty</Badge>
    default:          return <Badge variant="gray">{status}</Badge>
  }
}

export function invoiceStatusBadge(status: string) {
  switch (status) {
    case 'paid':    return <Badge variant="green"  dot>paid</Badge>
    case 'sent':    return <Badge variant="blue"   dot>sent</Badge>
    case 'overdue': return <Badge variant="red"    dot>overdue</Badge>
    case 'draft':   return <Badge variant="gray"   dot>draft</Badge>
    default:        return <Badge variant="gray">{status}</Badge>
  }
}

export function qbStatusBadge(status: string) {
  switch (status) {
    case 'synced':  return <Badge variant="green">✓ synced</Badge>
    case 'pending': return <Badge variant="amber">⏳ pending</Badge>
    case 'error':   return <Badge variant="red">✕ error</Badge>
    default:        return <Badge variant="gray">{status}</Badge>
  }
}
