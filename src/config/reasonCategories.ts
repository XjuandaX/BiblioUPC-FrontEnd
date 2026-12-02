export const rejectCategories = [
  'NOT_AVAILABLE', 'NOT_ACADEMIC', 'OUTSIDE_HOURS', 'REQUIREMENTS_NOT_MET',
  'OVER_CAPACITY', 'INSTITUTIONAL_BLOCK', 'OTHER',
] as const
export const cancelCategories = [...rejectCategories, 'CANCELLED_BY_USER'] as const
export const tabletCancelCategories = [...cancelCategories, 'NOT_PICKED_UP'] as const

export type RejectCategory = typeof rejectCategories[number]
export type CancelCategory = typeof cancelCategories[number]
export type TabletCancelCategory = typeof tabletCancelCategories[number]

export const reasonLabels: Record<TabletCancelCategory, string> = {
  NOT_AVAILABLE: 'Sin disponibilidad',
  NOT_ACADEMIC: 'No corresponde a un proceso académico',
  OUTSIDE_HOURS: 'Fuera del horario de atención',
  REQUIREMENTS_NOT_MET: 'No cumple requisitos o condiciones de uso',
  OVER_CAPACITY: 'Supera la capacidad del espacio',
  INSTITUTIONAL_BLOCK: 'Bloqueo por actividad institucional',
  OTHER: 'Otro motivo',
  CANCELLED_BY_USER: 'Cancelada por el usuario (pidió cancelar por teléfono o en persona)',
  NOT_PICKED_UP: 'No se recogió a tiempo',
}
