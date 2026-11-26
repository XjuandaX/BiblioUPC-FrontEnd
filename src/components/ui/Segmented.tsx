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
    // En móvil las opciones van en una sola fila desplazable (como las pestañas de una app); desde `sm` se reparten.
    <div role="radiogroup" aria-label={label} className={cn('no-scrollbar flex w-full min-w-0 max-w-full gap-2 overflow-x-auto sm:w-auto sm:flex-wrap sm:overflow-visible', className)}>
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={(e) => { onChange(o.value); e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }}
            className={cn(
              'inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors sm:py-1.5',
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
