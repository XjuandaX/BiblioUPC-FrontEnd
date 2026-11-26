import { useEffect, useRef, type DependencyList } from 'react'
import { cn } from '@/utils/misc'
import { today } from '@/utils/dates'
import { fmt } from '@/utils/dates'
import { Icon } from '@/components/ui/Icon'

export type CellVariant = 'available' | 'selected' | 'occupied' | 'blocked' | 'closed'

export interface GridCell {
  variant: CellVariant
  label?: string
}

const styles: Record<CellVariant, string> = {
  available: 'bg-emerald-200/80 text-brand-900 hover:bg-emerald-300',
  selected: 'bg-lime text-ink ring-2 ring-brand-700',
  occupied: 'bg-ink text-white',
  blocked: 'bg-amber-100 text-amber-800',
  closed: 'bg-slate-100 text-slate-400',
}

const legend: { variant: CellVariant; label: string }[] = [
  { variant: 'available', label: 'Disponible' },
  { variant: 'selected', label: 'Seleccionado' },
  { variant: 'occupied', label: 'Ocupado' },
  { variant: 'blocked', label: 'Bloqueado' },
  { variant: 'closed', label: 'No disponible' },
]

/** Guía de colores. `plain`: sin el título "Convenciones", centrada y en una sola línea (debajo de una tarjeta). */
export function Legend({ only, labels, plain, className }: { only?: CellVariant[]; labels?: Partial<Record<CellVariant, string>>; plain?: boolean; className?: string }) {
  return (
    <ul className={cn('flex flex-wrap items-center text-xs font-semibold text-ink-soft', plain ? 'justify-center gap-x-5 gap-y-2 px-2 py-1' : 'gap-x-4 gap-y-2 rounded-xl bg-tint px-4 py-3', className)}>
      {!plain && <li className="font-bold uppercase tracking-wide">Convenciones:</li>}
      {legend.filter((l) => !only || only.includes(l.variant)).map((l) => (
        <li key={l.variant} className="flex items-center gap-2">
          <span className={cn('size-4 rounded', styles[l.variant])} /> {labels?.[l.variant] ?? l.label}
        </li>
      ))}
    </ul>
  )
}

/**
 * Calendario semanal con scroll horizontal (móvil): lo desplaza para que el día de hoy (`data-today`) quede visible
 * junto a la columna fija de horas (`data-sticky-col`). Sin hoy en la semana, vuelve al inicio.
 */
export function useScrollToToday<T extends HTMLElement = HTMLDivElement>(deps: DependencyList) {
  const ref = useRef<T>(null)
  useEffect(() => {
    const box = ref.current
    if (!box || box.scrollWidth <= box.clientWidth) return
    const el = box.querySelector<HTMLElement>('[data-today]')
    if (!el) { box.scrollLeft = 0; return }
    const label = box.querySelector<HTMLElement>('[data-sticky-col]')?.offsetWidth ?? 0
    box.scrollLeft += el.getBoundingClientRect().left - box.getBoundingClientRect().left - label - 8
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps
  return ref
}

export function WeekNav({ label, onPrev, onNext, prevDisabled }: { label: string; onPrev: () => void; onNext: () => void; prevDisabled?: boolean }) {
  return (
    <div className="flex items-center gap-1 rounded-xl border border-line bg-white p-1">
      <button type="button" aria-label="Semana anterior" onClick={onPrev} disabled={prevDisabled} className="grid size-9 place-items-center rounded-lg hover:bg-tint disabled:opacity-40"><Icon name="chevron-left" /></button>
      <span className="min-w-44 px-2 text-center text-sm font-semibold">{label}</span>
      <button type="button" aria-label="Semana siguiente" onClick={onNext} className="grid size-9 place-items-center rounded-lg hover:bg-tint"><Icon name="chevron-right" /></button>
    </div>
  )
}

interface Props {
  days: string[] // ISO
  rows: { key: string; label: string }[]
  getCell: (day: string, rowKey: string) => GridCell
  onSelect?: (day: string, rowKey: string) => void
  /** Si es verdadero, solo las celdas "available" son interactivas. */
  rowLabelWidth?: string
  /** Filas más bajas y columna de horas más angosta (vista previa del administrador). */
  compact?: boolean
  /** Filas más altas (calendario público de espacios). */
  tall?: boolean
}

/** Cuadrícula semanal genérica (franjas × días). Se usa en asesorías y espacios. */
export function WeekGrid({ days, rows, getCell, onSelect, compact, tall }: Props) {
  const scroller = useScrollToToday(days)
  return (
    // El relleno evita que el anillo de la celda seleccionada se recorte en la última fila y en los bordes.
    <div ref={scroller} className="overflow-x-auto p-1">
      <div className={cn('grid min-w-[34rem]', compact ? 'gap-1' : 'gap-1.5')} style={{ gridTemplateColumns: `${compact ? '4rem' : '5.5rem'} repeat(${days.length}, minmax(0, 1fr))` }} role="grid">
        {/* La columna de horas queda fija al desplazar la semana en horizontal. */}
        <div data-sticky-col className="sticky left-0 z-10 bg-white" />
        {days.map((d) => (
          <div key={d} role="columnheader" data-today={d === today() || undefined} className={cn('rounded-lg bg-tint text-center text-xs font-bold capitalize text-ink-soft', compact ? 'py-1.5' : 'py-2')}>
            {fmt(d, 'EEE d')}
          </div>
        ))}
        {rows.map((r) => (
          <div key={r.key} className="contents" role="row">
            <div className="sticky left-0 z-10 flex items-center bg-white pr-1 text-xs font-semibold text-ink-soft">{r.label}</div>
            {days.map((d) => {
              const cell = getCell(d, r.key)
              const interactive = !!onSelect && (cell.variant === 'available' || cell.variant === 'selected')
              return (
                <button
                  key={d}
                  type="button"
                  role="gridcell"
                  disabled={!interactive}
                  aria-pressed={cell.variant === 'selected'}
                  aria-label={`${fmt(d, "EEEE d 'de' MMMM")}, ${r.label}: ${cell.label ?? cell.variant}`}
                  onClick={() => onSelect?.(d, r.key)}
                  className={cn('flex items-center justify-center rounded-lg px-1 text-xs font-bold transition-colors disabled:cursor-default', compact ? 'h-8' : tall ? 'h-14' : 'h-11', styles[cell.variant])}
                >
                  {cell.variant === 'occupied' ? <Icon name="lock" size={13} /> : cell.label}
                </button>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
