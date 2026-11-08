import type { EmailEvent, NotificationKind } from '@/types'
import { nextId } from '@/utils/misc'
import { db } from './db'

interface Vars {
  servicio: string
  fecha?: string
  motivo?: string
}

const TITLES: Record<NotificationKind, string> = {
  creada: 'Solicitud recibida',
  aprobada: 'Solicitud aprobada',
  rechazada: 'Solicitud rechazada',
  modificada: 'Solicitud modificada',
  cancelada: 'Solicitud cancelada',
  finalizada: 'Solicitud finalizada',
  fecha: 'Nueva fecha propuesta',
  bloqueo: 'Reserva cancelada por bloqueo institucional',
  recordatorio: 'Recordatorio de tu reserva',
  vencido: 'Préstamo de tablet vencido',
}

/** Evento del backend que corresponde a cada aviso (las plantillas se configuran en Parámetros generales, HU-28). */
const EVENT: Record<NotificationKind, EmailEvent> = {
  creada: 'REQUEST_CREATED',
  aprobada: 'REQUEST_APPROVED',
  rechazada: 'REQUEST_REJECTED',
  modificada: 'REQUEST_MODIFIED',
  cancelada: 'REQUEST_CANCELLED',
  finalizada: 'REQUEST_COMPLETED',
  fecha: 'RESCHEDULE_PROPOSED',
  bloqueo: 'REQUEST_CANCELLED',
  recordatorio: 'REMINDER',
  vencido: 'LOAN_OVERDUE_USER',
}

/** Igual que el backend: las variables van entre llaves sencillas y una variable desconocida queda tal cual. */
function render(template: string, vars: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (all, key: string) => vars[key] ?? all)
}

/**
 * Genera la notificación (y el "correo") para un usuario usando la plantilla activa del evento.
 * Sin plantilla se usa un texto genérico. En el backend real esto lo hace el servicio de notificaciones (HU-27).
 */
export function notify(userId: string, kind: NotificationKind, vars: Vars, link = '/mi-espacio/solicitudes') {
  const user = db.users.find((u) => u.id === userId)
  const template = db.templates.find((t) => t.active && t.event === EVENT[kind] && t.service === '')
  const values = {
    first_name: user?.name.split(' ')[0] ?? 'usuario',
    full_name: user?.name ?? 'usuario',
    request_type: vars.servicio,
    date: vars.fecha ?? '',
    reason: vars.motivo ?? '',
  }
  const fallback = `Hola {first_name}, ${TITLES[kind].toLowerCase()}: {request_type}${vars.fecha ? ' ({date})' : ''}.${vars.motivo ? ' Motivo: {reason}.' : ''}`
  db.notifications.unshift({
    id: nextId('n'),
    userId,
    kind,
    title: TITLES[kind],
    message: render(template?.body ?? fallback, values),
    createdAt: new Date().toISOString(),
    read: false,
    emailStatus: !template ? 'Sin correo' : user?.email ? 'Enviada' : 'Fallida',
    link,
  })
}
