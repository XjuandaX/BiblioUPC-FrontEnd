import { addMonths, format, getDay, parseISO, subMonths } from 'date-fns'
import { es } from 'date-fns/locale'
import type { CellState } from '@/types'
import { cn } from '@/utils/misc'
import { Icon } from '@/components/ui/Icon'

const dayStyles: Record<CellState, string> = {
  Disponible: 'bg-emerald-100 text-brand-900 hover:bg-emerald-200',
  Reservado: 'bg-ink text-white',
  Bloqueado: 'bg-amber-100 text-amber-800',
  Cerrado: 'bg-slate-100 text-slate-400',
}

interface Props {
  month: string // yyyy-MM
  onMonthChange: (m: string) => void
  states: Record<string, CellState>
  selectedDay?: string
  onSelectDay?: (day: string) => void
}

/** Vista mensual: un estado por día (no revela datos de quien reservó). */
export function MonthGrid({ month, onMonthChange, states, selectedDay, onSelectDay }: Props) {
  const first = parseISO(`${month}-01`)
  const offset = (getDay(first) + 6) % 7 // lunes = 0
  const days = Object.keys(states).sort()
  const shift = (d: Date) => format(d, 'yyyy-MM')

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button type="button" aria-label="Mes anterior" onClick={() => onMonthChange(shift(subMonths(first, 1)))} className="grid size-9 place-items-center rounded-lg hover:bg-tint"><Icon name="chevron-left" /></button>
        <h3 className="text-sm font-bold capitalize">{format(first, "MMMM 'de' yyyy", { locale: es })}</h3>
        <button type="button" aria-label="Mes siguiente" onClick={() => onMonthChange(shift(addMonths(first, 1)))} className="grid size-9 place-items-center rounded-lg hover:bg-tint"><Icon name="chevron-right" /></button>
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-bold text-ink-soft">
        {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => <div key={d} className="py-1">{d}</div>)}
        {Array.from({ length: offset }).map((_, i) => <div key={`o${i}`} />)}
        {days.map((day) => {
          const state = states[day]
          const selected = selectedDay === day
          return (
            <button
              key={day}
              type="button"
              disabled={state !== 'Disponible' || !onSelectDay}
              onClick={() => onSelectDay?.(day)}
              aria-label={`${format(parseISO(day), "d 'de' MMMM", { locale: es })}: ${state}`}
              className={cn('aspect-square rounded-lg text-sm font-bold transition-colors disabled:cursor-default', dayStyles[state], selected && 'bg-lime text-ink ring-2 ring-brand-700')}
            >
              {Number(day.slice(8))}
            </button>
          )
        })}
      </div>
    </div>
  )
}
