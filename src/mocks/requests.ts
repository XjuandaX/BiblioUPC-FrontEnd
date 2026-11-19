import type { ServiceRequest } from '@/types'
import { daysFromToday } from '@/utils/dates'

const iso = (n: number, h = 9, m = 30) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  d.setHours(h, m, 0, 0)
  return d.toISOString()
}

/** Solicitudes del usuario demo (estudiante). Las de asesoría se generan a partir de `mocks/advisories.ts` (ver `services/mock/db.ts`). */
export const mockRequests: ServiceRequest[] = [
  { id: 'RS-2026-0891', userId: 'u-est', kind: 'espacio', title: 'Reserva: Sala de Reuniones 2', status: 'Pendiente', createdAt: iso(-1, 14, 20), updatedAt: iso(-1, 14, 20), scheduledFor: daysFromToday(3), detail: 'Sustentación preliminar · 6 personas.' },
  { id: 'RS-2026-0870', userId: 'u-est', kind: 'espacio', title: 'Reserva: Sala de Reuniones 1', status: 'Rechazada', createdAt: iso(-6, 11, 0), updatedAt: iso(-5), scheduledFor: daysFromToday(-2), reason: 'Mantenimiento técnico programado en el sistema eléctrico.' },
  { id: 'CP-2026-0205', userId: 'u-est', kind: 'capacitacion', title: 'Capacitación: Búsqueda y recuperación de información', status: 'Aprobada', createdAt: iso(-8), updatedAt: iso(-4), scheduledFor: daysFromToday(12), detail: 'Presencial · 25 participantes.' },
  { id: 'TB-2026-0107', userId: 'u-est', kind: 'tablet', title: 'Préstamo de tablet', status: 'Cancelada', createdAt: iso(-15), updatedAt: iso(-14), reason: 'Cancelada por el usuario.' },
]
