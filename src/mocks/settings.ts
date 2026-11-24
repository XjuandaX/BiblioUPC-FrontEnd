import type { EmailTemplate, GeneralSettings } from '@/types'
import { daysFromToday } from '@/utils/dates'

/**
 * Parámetros de EJEMPLO: no son los periodos, festivos ni horarios oficiales de la UPC.
 * El administrador los reemplaza desde "Parámetros generales".
 */
export const mockSettings: GeneralSettings = {
  periods: [
    { id: 'p1', name: 'Periodo de ejemplo A', start: daysFromToday(-120), end: daysFromToday(-20), current: false },
    { id: 'p2', name: 'Periodo de ejemplo B', start: daysFromToday(-19), end: daysFromToday(100), current: true },
  ],
  holidays: [
    { id: 'h1', date: daysFromToday(15), name: 'Festivo de ejemplo 1' },
    { id: 'h2', date: daysFromToday(45), name: 'Festivo de ejemplo 2' },
  ],
  openingHours: [
    { day: 1, closed: false, open: '08:00', close: '18:00' },
    { day: 2, closed: false, open: '08:00', close: '18:00' },
    { day: 3, closed: false, open: '08:00', close: '18:00' },
    { day: 4, closed: false, open: '08:00', close: '18:00' },
    { day: 5, closed: false, open: '08:00', close: '18:00' },
    { day: 6, closed: false, open: '08:00', close: '12:00' },
    { day: 0, closed: true, open: '08:00', close: '12:00' },
  ],
  minNoticeDays: 3,
  repositoryUrl: 'http://repositorio.unicesar.edu.co/home',
  minHoursToCancel: 24,
  email: { senderName: 'Biblioteca UPC', replyTo: '', signature: 'Biblioteca · Universidad Popular del Cesar' },
  limits: { advisoryDurationMinutes: 60, advisoryMaxGroup: 5, tabletLoanHours: 3, tabletMaxLoanHours: 4, tabletMaxDaysAhead: 7, tabletPickupMinutes: 60, attendanceQrHours: 4 },
}

/** Plantillas de correo de EJEMPLO (solo modo mock). En modo API salen de `/notifications/templates/`. */
export const mockEmailTemplates: EmailTemplate[] = [
  { id: 't1', name: 'Solicitud creada', event: 'REQUEST_CREATED', service: '', subject: 'Recibimos tu solicitud #{request_id}', body: 'Hola {first_name}, recibimos tu solicitud de {request_type} para el {date}. Te avisaremos cuando sea revisada.', active: true },
  { id: 't2', name: 'Solicitud aprobada', event: 'REQUEST_APPROVED', service: '', subject: 'Tu solicitud #{request_id} fue aprobada', body: 'Hola {first_name}, tu solicitud de {request_type} para el {date} fue aprobada.', active: true },
  { id: 't3', name: 'Solicitud rechazada', event: 'REQUEST_REJECTED', service: '', subject: 'Tu solicitud #{request_id} fue rechazada', body: 'Hola {first_name}, lamentamos informarte que tu solicitud de {request_type} no pudo ser aprobada. Motivo: {reason}.', active: true },
  { id: 't4', name: 'Solicitud cancelada', event: 'REQUEST_CANCELLED', service: '', subject: 'Tu solicitud #{request_id} fue cancelada', body: 'Hola {first_name}, tu solicitud de {request_type} para el {date} fue cancelada. {reason}', active: true },
  { id: 't5', name: 'Recordatorio previo', event: 'REMINDER', service: '', subject: 'Recordatorio: {request_type}', body: 'Hola {first_name}, te recordamos tu {request_type} programada para el {date}.', active: true },
]
