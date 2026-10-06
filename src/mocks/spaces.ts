import type { Reservation, Space, SpaceBlock } from '@/types'
import { addDaysISO, daysFromToday, mondayOf, today } from '@/utils/dates'

/** Espacios de demostración: no corresponden a los espacios reales de la UPC. */
export const mockSpaces: Space[] = [
  { id: 's1', name: 'Sala de estudio grupal (demo)', kind: 'Sala de estudio', description: 'Espacio para trabajo colaborativo en grupo con pizarra acrílica y tomas de red.', capacity: 12, minCapacity: 3, photo: '', openTime: '08:00', closeTime: '20:00', status: 'Activo', features: ['Pizarra acrílica', 'Tomas de red'], floor: 'Piso 1' },
  { id: 's2', name: 'Sala de reuniones (demo)', kind: 'Sala de reuniones', description: 'Sala para reuniones y sustentaciones preliminares con videoconferencia.', capacity: 16, minCapacity: 2, photo: '', openTime: '08:00', closeTime: '20:00', status: 'Activo', features: ['Videoconferencia', 'Conectividad HDMI'], floor: 'Piso 2' },
  { id: 's3', name: 'Sala multimedia (demo)', kind: 'Sala multimedia', description: 'Sala con equipos para producción y consulta de contenidos multimedia.', capacity: 20, minCapacity: 5, photo: '', openTime: '08:00', closeTime: '18:00', status: 'Activo', features: ['Equipos de cómputo', 'Proyector'], floor: 'Piso 2' },
  { id: 's4', name: 'Cubículo individual (demo)', kind: 'Cubículo', description: 'Cubículo silencioso para estudio individual o en pareja.', capacity: 2, minCapacity: 1, photo: '', openTime: '08:00', closeTime: '20:00', status: 'Activo', features: ['Silencioso', 'Toma eléctrica'], floor: 'Piso 2' },
  { id: 's5', name: 'Laboratorio de informática (demo)', kind: 'Laboratorio', description: 'Laboratorio para talleres y prácticas con equipos de cómputo.', capacity: 30, minCapacity: 8, photo: '', openTime: '08:00', closeTime: '18:00', status: 'En mantenimiento', features: ['Equipos de cómputo', 'Videobeam'], floor: 'Piso 3' },
]

export const spaceExtras = ['Videobeam / pantalla interactiva', 'Conexión HDMI / adaptadores', 'Kit de marcadores y tablero borrable']
export const spacePurposes = ['Estudio grupal curricular', 'Trabajo de grado', 'Reunión de semillero', 'Sustentación preliminar', 'Taller o actividad académica', 'Otro']

const mon = mondayOf(today())
const ev = (by: string, action: string, reason?: string) => ({ at: new Date().toISOString(), by, action, reason })

export const mockReservations: Reservation[] = [
  { id: 'RS-2026-0891', spaceId: 's2', spaceName: 'Sala de reuniones (demo)', requesterId: 'u-est', requesterName: 'Estudiante Demo', date: daysFromToday(3), start: '10:00', end: '12:00', purpose: 'Sustentación preliminar', attendees: 6, extras: ['Videobeam / pantalla interactiva'], status: 'Pendiente', history: [ev('Estudiante Demo', 'Solicitud creada')] },
  { id: 'RS-2026-0870', spaceId: 's4', spaceName: 'Cubículo individual (demo)', requesterId: 'u-est', requesterName: 'Estudiante Demo', date: daysFromToday(-2), start: '14:00', end: '16:00', purpose: 'Estudio grupal curricular', attendees: 2, extras: [], status: 'Rechazada', history: [ev('Estudiante Demo', 'Solicitud creada'), ev('Personal Biblioteca Demo', 'Rechazada', 'Mantenimiento técnico programado en el sistema eléctrico.')] },
  { id: 'RS-2026-0865', spaceId: 's1', spaceName: 'Sala de estudio grupal (demo)', requesterId: 'u-e2', requesterName: 'Usuario Ficticio Uno', date: addDaysISO(mon, 1), start: '10:00', end: '12:00', purpose: 'Reunión de semillero', attendees: 8, extras: [], status: 'Aprobada', history: [ev('Usuario Ficticio Uno', 'Solicitud creada'), ev('Personal Biblioteca Demo', 'Aprobada')] },
  { id: 'RS-2026-0866', spaceId: 's1', spaceName: 'Sala de estudio grupal (demo)', requesterId: 'u-e3', requesterName: 'Usuario Ficticio Dos', date: addDaysISO(mon, 3), start: '14:00', end: '16:00', purpose: 'Trabajo de grado', attendees: 5, extras: [], status: 'Aprobada', history: [ev('Usuario Ficticio Dos', 'Solicitud creada'), ev('Personal Biblioteca Demo', 'Aprobada')] },
  { id: 'RS-2026-0867', spaceId: 's1', spaceName: 'Sala de estudio grupal (demo)', requesterId: 'u-doc', requesterName: 'Docente Demo', date: addDaysISO(mon, 4), start: '08:00', end: '10:00', purpose: 'Taller o actividad académica', attendees: 10, extras: ['Videobeam / pantalla interactiva'], status: 'Aprobada', history: [ev('Docente Demo', 'Solicitud creada'), ev('Personal Biblioteca Demo', 'Aprobada')] },
  { id: 'RS-2026-0868', spaceId: 's2', spaceName: 'Sala de reuniones (demo)', requesterId: 'u-adm', requesterName: 'Administrativo Demo', date: addDaysISO(mon, 2), start: '14:00', end: '16:00', purpose: 'Reunión de semillero', attendees: 10, extras: [], status: 'Pendiente', history: [ev('Administrativo Demo', 'Solicitud creada')] },
  { id: 'RS-2026-0869', spaceId: 's4', spaceName: 'Cubículo individual (demo)', requesterId: 'u-e2', requesterName: 'Usuario Ficticio Uno', date: daysFromToday(5), start: '16:00', end: '18:00', purpose: 'Estudio grupal curricular', attendees: 2, extras: [], status: 'Aprobada', history: [ev('Usuario Ficticio Uno', 'Solicitud creada'), ev('Personal Biblioteca Demo', 'Aprobada')] },
]

export const mockBlocks: SpaceBlock[] = [
  { id: 'b1', spaceId: 's3', from: daysFromToday(4), to: daysFromToday(5), kind: 'Evento institucional', reason: 'Jornada institucional (ejemplo)' },
  { id: 'b2', spaceId: 's5', from: daysFromToday(-3), to: daysFromToday(10), kind: 'Mantenimiento', reason: 'Mantenimiento de equipos (ejemplo)' },
]
