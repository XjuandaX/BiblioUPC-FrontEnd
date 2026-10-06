import { cn } from '@/utils/misc'

interface Props<T extends string> {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string; count?: number }[]
  label: string
  className?: string
}

/** Grupo de opciones tipo píldora (filtros de estado, modalidad, vista semanal/mensual…). */
export function Segmented<T extends string>({ value, onChange, options, label, className }: Props<T>) {
  return (
    <div role="radiogroup" aria-label={label} className={cn('flex flex-wrap gap-2', className)}>
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors',
              active ? 'bg-brand-700 text-white' : 'bg-tint text-ink-soft hover:bg-brand-100',
            )}
          >
            {o.label}
            {o.count !== undefined && (
              <span className={cn('rounded-full px-1.5 text-xs', active ? 'bg-white/25' : 'bg-white')}>{o.count}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}
