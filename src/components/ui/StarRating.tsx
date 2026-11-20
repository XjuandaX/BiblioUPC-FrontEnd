import { Icon } from './Icon'
import { cn } from '@/utils/misc'

/** Calificación de 1 a 5 estrellas. Sin `onChange` es de solo lectura. */
export function StarRating({ value, onChange, label = 'Calificación', size = 'md' }: { value: number; onChange?: (v: number) => void; label?: string; size?: 'sm' | 'md' }) {
  if (!onChange) {
    return (
      <span role="img" aria-label={`${label}: ${value} de 5`} className="inline-flex gap-0.5 text-amber-500">
        {[1, 2, 3, 4, 5].map((n) => <Icon key={n} name="star" size={size === 'sm' ? 14 : 18} className={n <= value ? 'fill-current' : 'text-slate-300'} />)}
      </span>
    )
  }
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} de 5`} onClick={() => onChange(n)} className={cn('grid size-10 place-items-center rounded-lg transition-colors', n <= value ? 'bg-amber-100 text-amber-600' : 'bg-tint text-slate-300 hover:text-amber-400')}>
          <Icon name="star" size={22} className={n <= value ? 'fill-current' : ''} />
        </button>
      ))}
    </div>
  )
}
