import type { IRequestsService } from '../contracts'
import type { ServiceRequest } from '@/types'
import { ApiError, http } from './http'
import { advisoryService } from './advisoryService'
import { hhmm, requestStatus } from './shared'
import { tabletsService } from './tabletsService'

interface BackendTraining {
  id: number
  status: string
  training_line: { name: string }
  desired_date: string
  desired_time: string
  created_at: string
}
interface BackendAppointment {
  id: number
  status: string
  topic: string
  date: string
  start_time: string
  created_at: string
}
interface BackendLoan {
  id: number
  status: string
  reserved_date: string
  start_time: string
  due_time: string
  conditions_accepted_at: string | null
}

const LOAN_STATUS: Record<string, ServiceRequest['status']> = { IN_PROGRESS: 'Aprobada', OVERDUE: 'Aprobada', COMPLETED: 'Completada' }

/**
 * "Mis solicitudes" se arma juntando lo que el usuario tiene en capacitaciones, asesorías y préstamos de tablets.
 * Las reservas de espacios aún no tienen "mis reservas" en el backend: salen de las creadas en este navegador.
 */
export const requestsService: IRequestsService = {
  async listForUser(userId) {
    const [trainings, appointments, loans] = await Promise.all([
      http.all<BackendTraining>('/trainings/requests/'),
      http.all<BackendAppointment>('/advisories/appointments/'),
      http.all<BackendLoan>('/tablets/loans/'),
    ])
    const reservations = JSON.parse(localStorage.getItem('biblioteca.myReservations') ?? '[]') as { id: string; spaceName: string; date: string; start: string; status: ServiceRequest['status'] }[]

    const out: ServiceRequest[] = [
      ...trainings.map((t) => ({
        id: `CP-${t.id}`,
        userId,
        kind: 'capacitacion' as const,
        title: `Capacitación: ${t.training_line.name}`,
        status: requestStatus(t.status),
        createdAt: t.created_at,
        updatedAt: t.created_at,
        scheduledFor: t.desired_date,
        detail: `${t.desired_date} · ${hhmm(t.desired_time)}`,
      })),
      ...appointments.map((a) => ({
        id: `AS-${a.id}`,
        userId,
        kind: 'asesoria' as const,
        title: `Asesoría: ${a.topic}`,
        status: requestStatus(a.status),
        createdAt: a.created_at,
        updatedAt: a.created_at,
        scheduledFor: a.date,
        detail: `${a.date} · ${hhmm(a.start_time)}`,
      })),
      ...loans.map((l) => ({
        id: `TB-${l.id}`,
        userId,
        kind: 'tablet' as const,
        title: 'Préstamo de tablet',
        status: LOAN_STATUS[l.status] ?? requestStatus(l.status),
        createdAt: l.conditions_accepted_at ?? l.reserved_date,
        updatedAt: l.conditions_accepted_at ?? l.reserved_date,
        scheduledFor: l.reserved_date,
        detail: `${l.reserved_date} · ${hhmm(l.start_time)}–${hhmm(l.due_time)}`,
      })),
      ...reservations.map((r) => ({
        id: r.id,
        userId,
        kind: 'espacio' as const,
        title: `Reserva: ${r.spaceName}`,
        status: r.status,
        createdAt: `${r.date}T${r.start}`,
        updatedAt: `${r.date}T${r.start}`,
        scheduledFor: r.date,
        detail: `${r.date} · ${r.start}`,
      })),
    ]
    return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  },

  async cancel(id) {
    if (id.startsWith('AS-')) {
      await advisoryService.cancelAppointment(id)
    } else if (id.startsWith('TB-')) {
      await tabletsService.cancelLoan(id)
    } else {
      throw new ApiError('Esta solicitud todavía no se puede cancelar desde el portal. Comunícate con la Biblioteca.', 501)
    }
    const fresh = (await this.listForUser('')).find((r) => r.id === id)
    if (!fresh) throw new ApiError('Solicitud no encontrada.', 404)
    return fresh
  },
}
