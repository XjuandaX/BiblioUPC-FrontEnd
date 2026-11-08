import type { INotificationsService } from '../contracts'
import type { NotificationKind, NotificationStatus } from '@/types'
import { http } from './http'

interface BackendNotification {
  id: number
  event_type: string
  event_label: string
  subject: string
  body: string
  request_id: number | null
  request_type: 'TRAINING' | 'ADVISORY' | 'SPACE_RESERVATION' | 'TABLET_LOAN' | null
  status_display: NotificationStatus
  created_at: string
  is_read: boolean
}

const KIND: Record<string, NotificationKind> = {
  REQUEST_CREATED: 'creada',
  REQUEST_APPROVED: 'aprobada',
  REQUEST_REJECTED: 'rechazada',
  REQUEST_MODIFIED: 'modificada',
  REQUEST_CANCELLED: 'cancelada',
  REQUEST_COMPLETED: 'finalizada',
  RESCHEDULE_PROPOSED: 'fecha',
  REMINDER: 'recordatorio',
  LOAN_OVERDUE_USER: 'vencido',
  LOAN_OVERDUE_STAFF: 'vencido',
}

/** A qué sección lleva cada aviso. Los préstamos del usuario se consultan en "Mis solicitudes". */
function linkOf(n: BackendNotification) {
  if (n.event_type === 'LOAN_OVERDUE_STAFF') return '/biblioteca/prestamos'
  if (!n.request_id) return undefined
  return n.request_type === 'SPACE_RESERVATION' ? '/mi-espacio/reservas' : '/mi-espacio/solicitudes'
}

/** HU-27: la campana muestra los avisos del usuario y qué pasó con su correo (`/notifications/me/`). */
export const notificationsService: INotificationsService = {
  async listForUser(userId) {
    const list = await http.all<BackendNotification>('/notifications/me/')
    return list.map((n) => ({
      id: String(n.id),
      userId,
      kind: KIND[n.event_type] ?? 'modificada',
      title: n.subject || n.event_label,
      message: n.body,
      createdAt: n.created_at,
      read: n.is_read,
      emailStatus: n.status_display,
      link: linkOf(n),
    }))
  },

  async markRead(id) {
    await http.post(`/notifications/me/${id}/read/`)
  },

  async markAllRead() {
    await http.post('/notifications/me/read-all/')
  },
}
