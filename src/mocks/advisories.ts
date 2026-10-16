import type { AdvisoryTopic, Appointment } from '@/types'
import { daysFromToday } from '@/utils/dates'

/** Genera franjas recurrentes bloqueadas: "<díaSemana>-<HH:mm>". */
const block = (days: number[], times: string[]) => days.flatMap((d) => times.map((t) => `${d}-${t}`))

/**
 * Todas las asesorías comparten el horario de oficina (config/schedule.ts).
 * Cada tema bloquea las franjas en las que NO se atiende; así el administrador organiza qué se atiende a qué hora.
 */
export const mockAdvisoryTopics: AdvisoryTopic[] = [
  {
    id: 't1',
    name: 'Bases de datos y catálogo',
    description: 'Búsqueda en bases de datos académicas y en el catálogo bibliográfico.',
    icon: 'database',
    facilitatorId: 'u-fac',
    facilitatorName: 'Facilitador Demo',
    blockedSlots: block([1, 2, 3, 4, 5], ['14:00', '15:00', '16:00', '17:00']),
    capacity: 1,
    modalities: ['Virtual', 'Presencial'],
    validFrom: daysFromToday(-30),
    validTo: daysFromToday(90),
    exceptions: [daysFromToday(9)],
    active: true,
  },
  {
    id: 't2',
    name: 'Normas de citación',
    description: 'Aplicación de normas de citación y estilo editorial.',
    icon: 'quote',
    facilitatorId: 'u-f2',
    facilitatorName: 'Facilitador Ficticio Dos',
    blockedSlots: [...block([1, 2, 3, 4, 5, 6], ['08:00', '09:00', '10:00', '11:00']), ...block([1, 3, 5], ['14:00', '15:00', '16:00', '17:00'])],
    capacity: 1,
    modalities: ['Virtual'],
    validFrom: daysFromToday(-30),
    validTo: daysFromToday(90),
    exceptions: [],
    active: true,
  },
  {
    id: 't3',
    name: 'Gestores bibliográficos',
    description: 'Organización de referencias con gestores bibliográficos.',
    icon: 'bookmark',
    facilitatorId: 'u-fac',
    facilitatorName: 'Facilitador Demo',
    blockedSlots: [...block([1, 2, 3, 4, 5, 6], ['08:00', '09:00', '10:00', '11:00']), ...block([2, 4], ['14:00', '15:00', '16:00', '17:00'])],
    capacity: 1,
    modalities: ['Virtual', 'Presencial'],
    validFrom: daysFromToday(-30),
    validTo: daysFromToday(90),
    exceptions: [],
    active: true,
  },
  {
    id: 't4',
    name: 'Publicación científica',
    description: 'Selección de revistas indexadas y criterios de publicación.',
    icon: 'file-text',
    facilitatorId: 'u-f2',
    facilitatorName: 'Facilitador Ficticio Dos',
    blockedSlots: block([1, 2, 4, 5, 6], ['08:00', '09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00']),
    capacity: 1,
    modalities: ['Virtual'],
    validFrom: daysFromToday(-30),
    validTo: daysFromToday(60),
    exceptions: [],
    active: false,
  },
]

// Citas de ejemplo en horas de mañana (válidas de lunes a sábado dentro del horario de oficina).
export const mockAppointments: Appointment[] = [
  { id: 'AS-2026-0412', topicId: 't1', topicName: 'Bases de datos y catálogo', facilitatorId: 'u-fac', date: daysFromToday(0), time: '09:00', modality: 'Virtual', requesterId: 'u-est', requesterName: 'Estudiante Demo', requesterProgram: 'Ingeniería de Sistemas (Facultad de Ingenierías y Tecnológicas)', requesterEmail: 'estudiante.demo@unicesar.edu.co', need: 'Búsqueda de literatura para el proyecto de grado.', status: 'Agendada' },
  { id: 'AS-2026-0413', topicId: 't1', topicName: 'Bases de datos y catálogo', facilitatorId: 'u-fac', date: daysFromToday(0), time: '10:00', modality: 'Presencial', requesterId: 'u-e2', requesterName: 'Usuario Ficticio Uno', requesterProgram: 'Enfermería (Facultad de Ciencias de la Salud)', requesterEmail: 'usuario.uno@unicesar.edu.co', need: 'Cómo acceder a artículos de texto completo.', status: 'Agendada' },
  { id: 'AS-2026-0414', topicId: 't3', topicName: 'Gestores bibliográficos', facilitatorId: 'u-fac', date: daysFromToday(1), time: '10:00', modality: 'Virtual', requesterId: 'u-e3', requesterName: 'Usuario Ficticio Dos', requesterProgram: 'Derecho (Facultad de Derecho, Ciencias Políticas y Sociales)', requesterEmail: 'usuario.dos@unicesar.edu.co', need: 'Importar referencias y generar la bibliografía.', status: 'Agendada' },
  { id: 'AS-2026-0411', topicId: 't1', topicName: 'Bases de datos y catálogo', facilitatorId: 'u-fac', date: daysFromToday(-2), time: '08:00', modality: 'Virtual', requesterId: 'u-e4', requesterName: 'Usuario Ficticio Tres', requesterProgram: 'Economía (Facultad de Ciencias Administrativas, Contables y Económicas)', requesterEmail: 'usuario.tres@unicesar.edu.co', need: 'Actualización en bases de datos suscritas.', status: 'Completada', result: 'Se orientó en ecuaciones de búsqueda. Sin novedades.' },
  { id: 'AS-2026-0415', topicId: 't2', topicName: 'Normas de citación', facilitatorId: 'u-f2', date: daysFromToday(2), time: '14:00', modality: 'Virtual', requesterId: 'u-est', requesterName: 'Estudiante Demo', requesterProgram: 'Ingeniería de Sistemas (Facultad de Ingenierías y Tecnológicas)', requesterEmail: 'estudiante.demo@unicesar.edu.co', need: 'Revisión de citas en el documento final.', status: 'Agendada' },
]
