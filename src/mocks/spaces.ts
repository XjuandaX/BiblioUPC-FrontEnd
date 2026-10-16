import type { Reservation, Space, SpaceBlock } from '@/types'
import { addDaysISO, daysFromToday, mondayOf, today } from '@/utils/dates'

/** La Biblioteca cuenta con dos salas: una en el primer piso y otra en el segundo. */
export const mockSpaces: Space[] = [
  { id: 's1', name: 'Sala de Reuniones 1', kind: 'Sala de reuniones', description: 'Sala de trabajo colaborativo ubicada en el primer piso.', capacity: 16, minCapacity: 2, photo: '', openTime: '08:00', closeTime: '18:00', status: 'Activo', features: ['Pizarra acrílica', 'Tomas de red'], floor: 'Piso 1' },
  { id: 's2', name: 'Sala de Reuniones 2', kind: 'Sala de reuniones', description: 'Sala de reuniones ubicada en el segundo piso, con videoconferencia.', capacity: 16, minCapacity: 2, photo: '', openTime: '08:00', closeTime: '18:00', status: 'Activo', features: ['Videoconferencia', 'Conectividad HDMI'], floor: 'Piso 2' },
]

export const spacePurposes = ['Estudio grupal curricular', 'Trabajo de grado', 'Reunión de semillero', 'Sustentación preliminar', 'Taller o actividad académica', 'Otro']

const mon = mondayOf(today())
const nextMon = addDaysISO(mon, 7)
const ev = (by: string, action: string, reason?: string) => ({ at: new Date().toISOString(), by, action, reason })

export const mockReservations: Reservation[] = [
  { id: 'RS-2026-0891', spaceId: 's2', spaceName: 'Sala de Reuniones 2', requesterId: 'u-est', requesterName: 'Estudiante Demo', date: nextMon, start: '10:00', end: '12:00', purpose: 'Sustentación preliminar', attendees: 6, status: 'Pendiente', history: [ev('Estudiante Demo', 'Solicitud creada')] },
  { id: 'RS-2026-0870', spaceId: 's1', spaceName: 'Sala de Reuniones 1', requesterId: 'u-est', requesterName: 'Estudiante Demo', date: daysFromToday(-2), start: '14:00', end: '16:00', purpose: 'Estudio grupal curricular', attendees: 4, status: 'Rechazada', history: [ev('Estudiante Demo', 'Solicitud creada'), ev('Facilitador Ficticio Dos', 'Rechazada', 'Mantenimiento técnico programado en el sistema eléctrico.')] },
  { id: 'RS-2026-0865', spaceId: 's1', spaceName: 'Sala de Reuniones 1', requesterId: 'u-e2', requesterName: 'Usuario Ficticio Uno', date: addDaysISO(nextMon, 1), start: '10:00', end: '12:00', purpose: 'Reunión de semillero', attendees: 8, status: 'Aprobada', history: [ev('Usuario Ficticio Uno', 'Solicitud creada'), ev('Facilitador Ficticio Dos', 'Aprobada')] },
  { id: 'RS-2026-0866', spaceId: 's1', spaceName: 'Sala de Reuniones 1', requesterId: 'u-e3', requesterName: 'Usuario Ficticio Dos', date: addDaysISO(nextMon, 3), start: '14:00', end: '16:00', purpose: 'Trabajo de grado', attendees: 5, status: 'Aprobada', history: [ev('Usuario Ficticio Dos', 'Solicitud creada'), ev('Facilitador Ficticio Dos', 'Aprobada')] },
  { id: 'RS-2026-0867', spaceId: 's1', spaceName: 'Sala de Reuniones 1', requesterId: 'u-e4', requesterName: 'Usuario Ficticio Tres', date: addDaysISO(nextMon, 4), start: '08:00', end: '10:00', purpose: 'Taller o actividad académica', attendees: 10, status: 'Aprobada', history: [ev('Usuario Ficticio Tres', 'Solicitud creada'), ev('Facilitador Ficticio Dos', 'Aprobada')] },
  { id: 'RS-2026-0868', spaceId: 's2', spaceName: 'Sala de Reuniones 2', requesterId: 'u-e5', requesterName: 'Usuario Ficticio Cuatro', date: addDaysISO(nextMon, 2), start: '14:00', end: '16:00', purpose: 'Reunión de semillero', attendees: 10, status: 'Pendiente', history: [ev('Usuario Ficticio Cuatro', 'Solicitud creada')] },
  { id: 'RS-2026-0869', spaceId: 's2', spaceName: 'Sala de Reuniones 2', requesterId: 'u-e2', requesterName: 'Usuario Ficticio Uno', date: addDaysISO(nextMon, 1), start: '16:00', end: '18:00', purpose: 'Estudio grupal curricular', attendees: 3, status: 'Aprobada', history: [ev('Usuario Ficticio Uno', 'Solicitud creada'), ev('Facilitador Ficticio Dos', 'Aprobada')] },
]

export const mockBlocks: SpaceBlock[] = [
  { id: 'b1', spaceId: 's2', from: addDaysISO(nextMon, 7), to: addDaysISO(nextMon, 7), kind: 'Evento institucional', reason: 'Jornada institucional (ejemplo)' },
]
