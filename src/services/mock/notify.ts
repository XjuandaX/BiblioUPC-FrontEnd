import type { MessageKey, NotificationKind } from '@/types'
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

/** Plantillas configurables en Parámetros generales (HU-28); modificada y bloqueo no tienen plantilla propia. */
const TEMPLATE_KEY: Partial<Record<NotificationKind, MessageKey>> = {
  creada: 'creada',
  aprobada: 'aprobada',
  rechazada: 'rechazada',
  cancelada: 'cancelada',
  recordatorio: 'recordatorio',
}

const FALLBACK: Record<'modificada' | 'bloqueo' | 'vencido', string> = {
  vencido: 'Hola {{nombre}}, el préstamo de {{servicio}} (límite de devolución: {{fecha}}) está vencido. {{motivo}}',
  modificada: 'Hola {{nombre}}, tu solicitud de {{servicio}} fue modificada. Nueva fecha: {{fecha}}. Motivo: {{motivo}}.',
  bloqueo: 'Hola {{nombre}}, tu reserva de {{servicio}} para el {{fecha}} fue cancelada por un bloqueo institucional. Motivo: {{motivo}}.',
}

function render(template: string, vars: Record<string, string>) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => vars[key] ?? '')
}

/**
 * Genera la notificación (y el "correo") para un usuario usando los textos configurados.
 * En el backend real, esto lo hará el servicio de notificaciones (HU-27).
 */
export function notify(userId: string, kind: NotificationKind, vars: Vars, link = '/mi-espacio/solicitudes') {
  const user = db.users.find((u) => u.id === userId)
  const key = TEMPLATE_KEY[kind]
  const template = key ? db.settings.messages[key] : FALLBACK[kind as 'modificada' | 'bloqueo' | 'vencido']
  const message = render(template, { nombre: user?.name ?? 'usuario', servicio: vars.servicio, fecha: vars.fecha ?? '', motivo: vars.motivo ?? '' })
  db.notifications.unshift({
    id: nextId('n'),
    userId,
    kind,
    title: TITLES[kind],
    message,
    createdAt: new Date().toISOString(),
    read: false,
    emailStatus: user?.email ? 'Enviada' : 'Fallida',
    link,
  })
}
