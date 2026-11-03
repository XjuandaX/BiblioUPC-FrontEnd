import type { EmailEvent, EmailService } from '@/types'

/** Eventos que generan un correo automático (mismos nombres que el backend, `notifications.EventType`). */
export const emailEventLabels: Record<EmailEvent, string> = {
  REQUEST_CREATED: 'Solicitud creada',
  REQUEST_APPROVED: 'Solicitud aprobada',
  REQUEST_REJECTED: 'Solicitud rechazada',
  REQUEST_MODIFIED: 'Solicitud modificada',
  REQUEST_CANCELLED: 'Solicitud cancelada',
  REQUEST_COMPLETED: 'Solicitud finalizada',
  RESCHEDULE_PROPOSED: 'Nueva fecha propuesta',
  REMINDER: 'Recordatorio previo',
  LOAN_OVERDUE_USER: 'Préstamo vencido (usuario)',
  LOAN_OVERDUE_STAFF: 'Préstamo vencido (responsable)',
}
export const emailEvents = Object.keys(emailEventLabels) as EmailEvent[]

/** '' = la plantilla aplica a todos los servicios; una plantilla de un servicio tiene prioridad sobre la general. */
export const emailServiceLabels: Record<EmailService, string> = {
  '': 'Todos los servicios',
  TRAINING: 'Capacitación',
  ADVISORY: 'Asesoría',
  SPACE_RESERVATION: 'Reserva de espacio',
  TABLET_LOAN: 'Préstamo de tablet',
}
export const emailServices = Object.keys(emailServiceLabels) as EmailService[]

/**
 * Variables que el backend reemplaza en el asunto y el cuerpo. Se escriben entre llaves sencillas: {first_name}.
 * Una variable que el servicio no envía queda tal cual en el correo.
 */
const common = [
  { key: 'first_name', label: 'Nombre' },
  { key: 'full_name', label: 'Nombre completo' },
  { key: 'request_id', label: 'N.º de solicitud' },
  { key: 'request_type', label: 'Servicio' },
]
export const emailVariables: Record<EmailService, { key: string; label: string }[]> = {
  '': common,
  TRAINING: [
    ...common,
    { key: 'training_line', label: 'Línea de formación' },
    { key: 'desired_date', label: 'Fecha solicitada' },
    { key: 'desired_time', label: 'Hora solicitada' },
    { key: 'proposed_date', label: 'Fecha propuesta' },
    { key: 'proposed_time', label: 'Hora propuesta' },
    { key: 'reason', label: 'Motivo' },
    { key: 'result', label: 'Resultado' },
  ],
  ADVISORY: [
    ...common,
    { key: 'topic', label: 'Tema' },
    { key: 'facilitator', label: 'Facilitador' },
    { key: 'date', label: 'Fecha' },
    { key: 'start_time', label: 'Hora de inicio' },
    { key: 'end_time', label: 'Hora de fin' },
    { key: 'cancel_hours', label: 'Horas para cancelar' },
  ],
  SPACE_RESERVATION: [
    ...common,
    { key: 'space', label: 'Espacio' },
    { key: 'date', label: 'Fecha' },
    { key: 'start_time', label: 'Hora de inicio' },
    { key: 'end_time', label: 'Hora de fin' },
    { key: 'attendees', label: 'Asistentes' },
    { key: 'changes', label: 'Cambios' },
    { key: 'reason', label: 'Motivo' },
  ],
  TABLET_LOAN: [
    ...common,
    { key: 'tablet', label: 'Tablet' },
    { key: 'date', label: 'Fecha' },
    { key: 'start_time', label: 'Hora de inicio' },
    { key: 'end_time', label: 'Hora de fin' },
    { key: 'due', label: 'Límite de devolución' },
    { key: 'reason', label: 'Motivo' },
    { key: 'requester_name', label: 'Solicitante (vencidos)' },
    { key: 'requester_email', label: 'Correo del solicitante (vencidos)' },
  ],
}
