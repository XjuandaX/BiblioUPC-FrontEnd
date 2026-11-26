import { Icon } from '@/components/ui/Icon'
import { qk, useQuery } from '@/hooks/useData'
import { services } from '@/services'

/** Condiciones de respaldo mientras la Biblioteca no publique la página `condiciones-tablets`. */
export const DEFAULT_TABLET_CONDITIONS = [
  'Uso exclusivo dentro del campus para fines académicos.',
  'Presenta tu carné institucional o tu correo institucional activo.',
  'Debes estar a paz y salvo en el sistema bibliotecario.',
  'La devolución se registra al finalizar el préstamo; los retrasos generan recordatorios.',
]

/** La página `condiciones-tablets` del portal: una condición por línea. */
export function useTabletConditions(fallback: string[] = DEFAULT_TABLET_CONDITIONS) {
  const page = useQuery({ queryKey: qk.page('condiciones-tablets'), queryFn: () => services.content.getPage('condiciones-tablets'), staleTime: 10 * 60_000 })
  const lines = (page.data?.body ?? '')
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
    .filter(Boolean)
  return { official: lines.length > 0, conditions: lines.length ? lines : fallback }
}

export function TabletConditionsList({ fallback }: { fallback?: string[] }) {
  const { conditions } = useTabletConditions(fallback)
  return (
    <ul className="space-y-2 text-sm text-ink-soft">
      {conditions.map((c) => <li key={c} className="flex gap-2"><Icon name="check-circle" size={16} className="mt-0.5 shrink-0 text-brand-600" />{c}</li>)}
    </ul>
  )
}
