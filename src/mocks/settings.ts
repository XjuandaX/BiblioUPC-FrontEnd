import type { GeneralSettings } from '@/types'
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
  minHoursToRequest: 24,
  repositoryUrl: 'http://repositorio.unicesar.edu.co/home',
  minHoursToCancel: 2,
  messages: {
    creada: 'Hola {{nombre}}, recibimos tu solicitud de {{servicio}} para el {{fecha}}. Te avisaremos cuando sea revisada.',
    aprobada: 'Hola {{nombre}}, tu solicitud de {{servicio}} para el {{fecha}} fue aprobada.',
    rechazada: 'Hola {{nombre}}, lamentamos informarte que tu solicitud de {{servicio}} no pudo ser aprobada. Motivo: {{motivo}}.',
    cancelada: 'Hola {{nombre}}, tu solicitud de {{servicio}} para el {{fecha}} fue cancelada.',
    recordatorio: 'Hola {{nombre}}, te recordamos tu cita de {{servicio}} programada para el {{fecha}}.',
  },
}
