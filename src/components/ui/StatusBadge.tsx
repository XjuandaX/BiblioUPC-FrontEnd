import { cn } from '@/utils/misc'

const tones = {
  green: 'bg-emerald-100 text-emerald-800',
  amber: 'bg-amber-100 text-amber-800',
  red: 'bg-red-100 text-red-700',
  blue: 'bg-sky-100 text-sky-800',
  violet: 'bg-done-soft text-done',
  gray: 'bg-slate-100 text-slate-600',
  lime: 'bg-lime-soft text-brand-900',
} as const

type Tone = keyof typeof tones

/** Estado → color. Cubre solicitudes, reservas, contenidos, tablets, espacios y citas. */
const map: Record<string, Tone> = {
  Pendiente: 'amber',
  'En revisión': 'blue',
  Aprobada: 'green',
  Rechazada: 'red',
  Completada: 'violet',
  Cancelada: 'gray',
  // Etiquetas reales del backend (HU-08).
  'Nueva fecha propuesta': 'blue',
  'En curso': 'violet',
  Finalizada: 'violet',
  Agendada: 'blue',
  Inasistencia: 'red',
  Reservada: 'blue',
  Entregada: 'violet',
  Devuelta: 'green',
  Vencida: 'red',
  Publicado: 'green',
  Borrador: 'gray',
  Oculto: 'amber',
  Disponible: 'green',
  Prestada: 'blue',
  'En mantenimiento': 'amber',
  'No disponible': 'gray',
  Dañada: 'red',
  'Dada de baja': 'gray',
  Activo: 'green',
  Inactivo: 'gray',
  Activa: 'green',
  Inactiva: 'gray',
}

export function StatusBadge({ status, tone, className }: { status: string; tone?: Tone; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold select-none transition-all duration-200 ease-in-out hover:brightness-95', tones[tone ?? map[status] ?? 'gray'], className)}>
      <span className="size-1.5 rounded-full bg-current transition-transform duration-200" aria-hidden="true" />
      {status}
    </span>
  )
}
