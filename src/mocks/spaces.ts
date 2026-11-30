import type { Reservation, Space, SpaceBlock } from '@/types'
import { addDaysISO, daysFromToday, mondayOf, today } from '@/utils/dates'

/** Catálogo de demostración de la Biblioteca. */
export const mockSpaces: Space[] = [
  { id: 's1', name: 'Virtualteca', kind: 'Sala multimedia', location: 'Biblioteca piso 1', description: 'Espacio con equipos para consultar la biblioteca virtual, las bases de datos y el repositorio.', capacity: 20, photo: '', openTime: '08:00', closeTime: '18:00', status: 'Activo', features: [] },
  { id: 's2', name: 'Sala de Reuniones', kind: 'Sala de estudio', location: 'Biblioteca piso 1', description: 'Sala cerrada para reuniones, comités, talleres y actividades académicas.', capacity: 20, photo: '', openTime: '08:00', closeTime: '18:00', status: 'Activo', features: [] },
]

export const spacePurposes = ['Estudio grupal curricular', 'Trabajo de grado', 'Reunión de semillero', 'Sustentación preliminar', 'Taller o actividad académica', 'Otro']

const mon = mondayOf(today())
const nextMon = addDaysISO(mon, 7)
const ev = (by: string, action: string, reason?: string) => ({ at: new Date().toISOString(), by, action, reason })

export const mockReservations: Reservation[] = [
  { id: 'RS-2026-0891', spaceId: 's2', spaceName: 'Sala de Reuniones', requesterId: 'u-est', requesterName: 'Valentina Ríos Mendoza', date: nextMon, start: '10:00', end: '12:00', purpose: 'Sustentación preliminar', attendees: 6, status: 'Pendiente', history: [ev('Valentina Ríos Mendoza', 'Solicitud creada')] },
  { id: 'RS-2026-0870', spaceId: 's1', spaceName: 'Virtualteca', requesterId: 'u-est', requesterName: 'Valentina Ríos Mendoza', date: daysFromToday(-2), start: '14:00', end: '16:00', purpose: 'Estudio grupal curricular', attendees: 4, status: 'Rechazada', history: [ev('Valentina Ríos Mendoza', 'Solicitud creada'), ev('Marcela Rojas Villero', 'Rechazada', 'Mantenimiento técnico programado en el sistema eléctrico.')] },
  { id: 'RS-2026-0865', spaceId: 's1', spaceName: 'Virtualteca', requesterId: 'u-e2', requesterName: 'Laura Sofía Peña', date: addDaysISO(nextMon, 1), start: '10:00', end: '12:00', purpose: 'Reunión de semillero', attendees: 8, status: 'Aprobada', history: [ev('Laura Sofía Peña', 'Solicitud creada'), ev('Marcela Rojas Villero', 'Aprobada')] },
  { id: 'RS-2026-0866', spaceId: 's1', spaceName: 'Virtualteca', requesterId: 'u-e3', requesterName: 'Daniel Felipe Orozco', date: addDaysISO(nextMon, 3), start: '14:00', end: '16:00', purpose: 'Trabajo de grado', attendees: 5, status: 'Aprobada', history: [ev('Daniel Felipe Orozco', 'Solicitud creada'), ev('Marcela Rojas Villero', 'Aprobada')] },
  { id: 'RS-2026-0867', spaceId: 's1', spaceName: 'Virtualteca', requesterId: 'u-e4', requesterName: 'María Camila Pacheco', date: addDaysISO(nextMon, 4), start: '08:00', end: '10:00', purpose: 'Taller o actividad académica', attendees: 10, status: 'Aprobada', history: [ev('María Camila Pacheco', 'Solicitud creada'), ev('Marcela Rojas Villero', 'Aprobada')] },
  { id: 'RS-2026-0868', spaceId: 's2', spaceName: 'Sala de Reuniones', requesterId: 'u-e5', requesterName: 'Santiago Rangel Arzuaga', date: addDaysISO(nextMon, 2), start: '14:00', end: '16:00', purpose: 'Reunión de semillero', attendees: 10, status: 'Pendiente', history: [ev('Santiago Rangel Arzuaga', 'Solicitud creada')] },
  { id: 'RS-2026-0869', spaceId: 's2', spaceName: 'Sala de Reuniones', requesterId: 'u-e2', requesterName: 'Laura Sofía Peña', date: addDaysISO(nextMon, 1), start: '16:00', end: '18:00', purpose: 'Estudio grupal curricular', attendees: 3, status: 'Aprobada', history: [ev('Laura Sofía Peña', 'Solicitud creada'), ev('Marcela Rojas Villero', 'Aprobada')] },
]

export const mockBlocks: SpaceBlock[] = [
  { id: 'b1', spaceId: 's2', from: addDaysISO(nextMon, 7), to: addDaysISO(nextMon, 7), kind: 'Evento institucional', reason: 'Jornada institucional (ejemplo)' },
]
