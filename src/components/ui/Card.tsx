import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/utils/misc'
import { Icon } from './Icon'
import type { Tone } from '@/types'

export const toneStyles: Record<Tone, { bg: string; text: string; bar: string; border: string }> = {
  capacitaciones: { bg: 'bg-capacitaciones-soft', text: 'text-capacitaciones', bar: 'border-t-capacitaciones', border: 'border-capacitaciones/40' },
  asesorias: { bg: 'bg-asesorias-soft', text: 'text-asesorias', bar: 'border-t-asesorias', border: 'border-asesorias/40' },
  espacios: { bg: 'bg-espacios-soft', text: 'text-espacios-ink', bar: 'border-t-espacios-ink', border: 'border-espacios-ink/40' },
  tablets: { bg: 'bg-tablets-soft', text: 'text-tablets', bar: 'border-t-tablets', border: 'border-tablets/40' },
  repositorio: { bg: 'bg-repositorio-soft', text: 'text-repositorio', bar: 'border-t-repositorio', border: 'border-repositorio/40' },
  prestamo: { bg: 'bg-prestamo-soft', text: 'text-prestamo', bar: 'border-t-prestamo', border: 'border-prestamo/40' },
  brand: { bg: 'bg-brand-50', text: 'text-brand-700', bar: 'border-t-brand-700', border: 'border-brand-500/40' },
}

export function Card({ children, className, padded = true, ...rest }: { children: ReactNode; className?: string; padded?: boolean } & Omit<HTMLAttributes<HTMLElement>, 'className' | 'children'>) {
  return <section {...rest} className={cn('rounded-2xl border border-line/70 bg-white shadow-[0_1px_2px_rgba(19,27,46,0.04)]', padded && 'p-5 sm:p-6', className)}>{children}</section>
}

export function CardHeading({ icon, title, subtitle, action }: { icon?: string; title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        {icon && <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><Icon name={icon} /></span>}
        <div>
          <h2 className="text-lg font-bold leading-tight">{title}</h2>
          {subtitle && <p className="text-sm text-ink-soft">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  )
}

/** Tarjeta de indicador (dashboards). */
export function DashboardCard({ label, value, delta, hint, icon, tone = 'brand' }: { label: string; value: string | number; delta?: number; hint?: string; icon: string; tone?: Tone }) {
  const t = toneStyles[tone]
  return (
    // En móvil la tarjeta es más compacta: dos por fila sin que el indicador ocupe media pantalla.
    <div className={cn('min-w-0 rounded-2xl border border-line/70 border-t-4 bg-white p-3.5 sm:p-5', t.bar)}>
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        <p className="min-w-0 text-[11px] font-semibold uppercase leading-snug tracking-wide text-ink-soft sm:text-xs">{label}</p>
        <span className={cn('grid size-8 shrink-0 place-items-center rounded-xl sm:size-9', t.bg, t.text)}><Icon name={icon} size={18} /></span>
      </div>
      <div className="mt-2 flex flex-wrap items-baseline gap-x-2 sm:mt-3">
        <span className="break-words text-2xl font-extrabold leading-tight sm:text-3xl">{value}</span>
        {delta !== undefined && (
          <span className={cn('text-xs font-bold', delta >= 0 ? 'text-brand-600' : 'text-red-600')}>
            {delta >= 0 ? '↗ +' : '↘ '}{delta}%
          </span>
        )}
      </div>
      {hint && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
    </div>
  )
}
