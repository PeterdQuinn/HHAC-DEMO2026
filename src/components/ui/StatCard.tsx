import { cn } from '@/lib/utils'
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react'

interface StatCardProps {
  title: string
  value: string
  change?: string
  changeDir?: 'up' | 'down'
  icon: LucideIcon
  iconColor?: string
  iconBg?: string
  delay?: number
}

export default function StatCard({
  title, value, change, changeDir = 'up', icon: Icon, iconColor = 'text-brand', iconBg = 'bg-brand-50', delay = 0
}: StatCardProps) {
  return (
    <div
      className="bg-white rounded-2xl border border-gray-100 p-5 flex flex-col gap-4 animate-slide-up hover:border-gray-200 hover:shadow-sm transition-all duration-200"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium text-gray-600">{title}</p>
        <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center', iconBg)}>
          <Icon className={cn('w-4.5 h-4.5', iconColor)} size={18} />
        </div>
      </div>
      <div>
        <p className="text-[2.125rem] font-semibold text-gray-900 leading-none mb-1.5 tracking-tight">{value}</p>
        {change && (
          <div className={cn('flex items-center gap-1.5 text-sm font-medium', changeDir === 'up' ? 'text-emerald-600' : 'text-red-500')}>
            {changeDir === 'up' ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            {change}
          </div>
        )}
      </div>
    </div>
  )
}
