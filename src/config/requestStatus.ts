const general: Record<string, string> = {
  PENDING: 'Pendiente', APPROVED: 'Aprobada', RESCHEDULE_PROPOSED: 'Nueva fecha propuesta',
  IN_PROGRESS: 'En curso', OVERDUE: 'Vencida', COMPLETED: 'Finalizada', REJECTED: 'Rechazada', CANCELLED: 'Cancelada',
}

const tablet: Record<string, string> = {
  PENDING: 'Reservado', APPROVED: 'Reservado', IN_PROGRESS: 'Entregado', OVERDUE: 'Vencido', COMPLETED: 'Devuelto', CANCELLED: 'Cancelado',
}

export const requestStatusLabel = (code: string, fallback: string, isTablet = false) =>
  (isTablet ? tablet[code] : undefined) ?? general[code] ?? fallback

/** Etiquetas internas de préstamos históricos y del modo de demostración. */
export const loanStatusCode = {
  Reservada: 'APPROVED', Entregada: 'IN_PROGRESS', Vencida: 'OVERDUE', Devuelta: 'COMPLETED', Cancelada: 'CANCELLED',
} as const
