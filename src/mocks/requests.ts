import type { ServiceRequest } from '@/types'
import { daysFromToday } from '@/utils/dates'

const iso = (n: number, h = 9, m = 30) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  d.setHours(h, m, 0, 0)
  return d.toISOString()
}

/** Solicitudes del usuario demo (estudiante). Los radicados coinciden con los de otros mocks. */
export const mockRequests: ServiceRequest[] = [
  { id: 'AS-2026-0412', userId: 'u-est', kind: 'asesoria', title: 'Asesoría: Bases de datos y catálogo', status: 'Aprobada', createdAt: iso(-3), updatedAt: iso(-2), scheduledFor: daysFromToday(0), detail: 'Modalidad virtual. Búsqueda de literatura para el proyecto de grado.' },
  { id: 'RS-2026-0891', userId: 'u-est', kind: 'espacio', title: 'Reserva: Sala de reuniones (demo)', status: 'Pendiente', createdAt: iso(-1, 14, 20), updatedAt: iso(-1, 14, 20), scheduledFor: daysFromToday(3), detail: 'Sustentación preliminar · 6 personas.' },
  { id: 'RS-2026-0870', userId: 'u-est', kind: 'espacio', title: 'Reserva: Cubículo individual (demo)', status: 'Rechazada', createdAt: iso(-6, 11, 0), updatedAt: iso(-5), scheduledFor: daysFromToday(-2), reason: 'Mantenimiento técnico programado en el sistema eléctrico.' },
  { id: 'CP-2026-0205', userId: 'u-est', kind: 'capacitacion', title: 'Capacitación: Búsqueda y recuperación de información', status: 'Aprobada', createdAt: iso(-8), updatedAt: iso(-4), scheduledFor: daysFromToday(12), detail: 'Presencial · 25 participantes.' },
  { id: 'AS-2026-0398', userId: 'u-est', kind: 'asesoria', title: 'Asesoría: Normas de citación', status: 'Completada', createdAt: iso(-25), updatedAt: iso(-20), scheduledFor: daysFromToday(-20), detail: 'Revisión de citas del informe final.' },
  { id: 'TB-2026-0107', userId: 'u-est', kind: 'tablet', title: 'Préstamo de tablet', status: 'Cancelada', createdAt: iso(-15), updatedAt: iso(-14), reason: 'Cancelada por el usuario.' },
]
