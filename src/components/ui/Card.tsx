import type { ReactNode } from 'react'
import { cn } from '@/utils/misc'
import { Icon } from './Icon'
import type { Tone } from '@/types'

export const toneStyles: Record<Tone, { bg: string; text: string; bar: string; border: string }> = {
  violet: { bg: 'bg-violet-soft', text: 'text-violet', bar: 'border-t-violet', border: 'border-violet/40' },
  cyan: { bg: 'bg-cyan-soft', text: 'text-cyan', bar: 'border-t-cyan', border: 'border-cyan/40' },
  lime: { bg: 'bg-lime-soft', text: 'text-lime-ink', bar: 'border-t-lime-ink', border: 'border-lime-ink/40' },
  orange: { bg: 'bg-orange-soft', text: 'text-orange', bar: 'border-t-orange', border: 'border-orange/40' },
  brand: { bg: 'bg-brand-50', text: 'text-brand-700', bar: 'border-t-brand-700', border: 'border-brand-500/40' },
}

export function Card({
  children,
  className,
  padded = true,
  interactive = true,
}: {
  children: ReactNode
  className?: string
  padded?: boolean
  interactive?: boolean
}) {
  return (
    <section
      className={cn(
        'rounded-2xl border border-line/80 bg-white shadow-sm',
        'transition-all duration-300 ease-out',
        interactive && 'hover:-translate-y-1.5 hover:shadow-xl hover:border-brand-300/90',
        padded && 'p-5 sm:p-6',
        className
      )}
    >
      {children}
    </section>
  )
}

export function CardHeading({
  icon,
  title,
  subtitle,
  action,
}: {
  icon?: string
  title: string
  subtitle?: string
  action?: ReactNode
}) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        {icon && (
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 shadow-xs ring-1 ring-brand-200/50">
            <Icon name={icon} />
          </span>
        )}
        <div>
          <h2 className="font-heading text-lg font-bold leading-tight">{title}</h2>
          {subtitle && <p className="text-sm text-ink-soft">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  )
}

/** Tarjeta de indicador (dashboards) con micro-interacción de elevación sutil. */
export function DashboardCard({
  label,
  value,
  delta,
  hint,
  icon,
  tone = 'brand',
}: {
  label: string
  value: string | number
  delta?: number
  hint?: string
  icon: string
  tone?: Tone
}) {
  const t = toneStyles[tone]
  return (
    <div
      className={cn(
        'group rounded-2xl border border-line/80 border-t-4 bg-white p-5 shadow-sm',
        'transition-all duration-300 ease-out hover:-translate-y-1.5 hover:shadow-lg hover:border-brand-300',
        t.bar
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">{label}</p>
        <span
          className={cn(
            'grid size-10 shrink-0 place-items-center rounded-xl shadow-xs transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3',
            t.bg,
            t.text
          )}
        >
          <Icon name={icon} />
        </span>
      </div>
      <div className="mt-3 flex items-baseline gap-2">
        <span className="font-heading text-3xl font-extrabold tracking-tight text-ink">{value}</span>
        {delta !== undefined && (
          <span className={cn('text-xs font-bold', delta >= 0 ? 'text-brand-600' : 'text-red-600')}>
            {delta >= 0 ? '↗ +' : '↘ '}
            {delta}%
          </span>
        )}
      </div>
      {hint && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
    </div>
  )
}
