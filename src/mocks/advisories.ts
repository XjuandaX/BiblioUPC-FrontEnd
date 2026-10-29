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
    facilitatorName: 'Andrés Quintero',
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
    facilitatorName: 'Marcela Rojas Villero',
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
    facilitatorName: 'Andrés Quintero',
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
    facilitatorName: 'Marcela Rojas Villero',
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
  { id: 'AS-2026-0412', topicId: 't1', topicName: 'Bases de datos y catálogo', facilitatorId: 'u-fac', date: daysFromToday(0), time: '09:00', modality: 'Virtual', requesterId: 'u-est', requesterName: 'Valentina Ríos Mendoza', requesterProgram: 'Ingeniería de Sistemas (Facultad de Ingenierías y Tecnológicas)', requesterEmail: 'estudiante.demo@unicesar.edu.co', need: 'Búsqueda de literatura para el proyecto de grado.', status: 'Agendada' },
  { id: 'AS-2026-0413', topicId: 't1', topicName: 'Bases de datos y catálogo', facilitatorId: 'u-fac', date: daysFromToday(0), time: '10:00', modality: 'Presencial', requesterId: 'u-e2', requesterName: 'Laura Sofía Peña', requesterProgram: 'Enfermería (Facultad de Ciencias de la Salud)', requesterEmail: 'usuario.uno@unicesar.edu.co', need: 'Cómo acceder a artículos de texto completo.', status: 'Agendada' },
  { id: 'AS-2026-0414', topicId: 't3', topicName: 'Gestores bibliográficos', facilitatorId: 'u-fac', date: daysFromToday(1), time: '10:00', modality: 'Virtual', requesterId: 'u-e3', requesterName: 'Daniel Felipe Orozco', requesterProgram: 'Derecho (Facultad de Derecho, Ciencias Políticas y Sociales)', requesterEmail: 'usuario.dos@unicesar.edu.co', need: 'Importar referencias y generar la bibliografía.', status: 'Agendada' },
  { id: 'AS-2026-0411', topicId: 't1', topicName: 'Bases de datos y catálogo', facilitatorId: 'u-fac', date: daysFromToday(-2), time: '08:00', modality: 'Virtual', requesterId: 'u-e4', requesterName: 'María Camila Pacheco', requesterProgram: 'Economía (Facultad de Ciencias Administrativas, Contables y Económicas)', requesterEmail: 'usuario.tres@unicesar.edu.co', need: 'Actualización en bases de datos suscritas.', status: 'Completada', result: 'Se orientó en ecuaciones de búsqueda. Sin novedades.' },
  { id: 'AS-2026-0415', topicId: 't2', topicName: 'Normas de citación', facilitatorId: 'u-f2', date: daysFromToday(2), time: '14:00', modality: 'Virtual', requesterId: 'u-est', requesterName: 'Valentina Ríos Mendoza', requesterProgram: 'Ingeniería de Sistemas (Facultad de Ingenierías y Tecnológicas)', requesterEmail: 'estudiante.demo@unicesar.edu.co', need: 'Revisión de citas en el documento final.', status: 'Agendada' },
]

/** Citas adicionales de ejemplo (pasadas y futuras, en distintos estados) para probar la paginación de la agenda. */
const people = [
  ['u-est', 'Valentina Ríos Mendoza', 'estudiante.demo@unicesar.edu.co', 'Ingeniería de Sistemas (Facultad de Ingenierías y Tecnológicas)'],
  ['u-e2', 'Laura Sofía Peña', 'usuario.uno@unicesar.edu.co', 'Enfermería (Facultad de Ciencias de la Salud)'],
  ['u-e3', 'Daniel Felipe Orozco', 'usuario.dos@unicesar.edu.co', 'Derecho (Facultad de Derecho, Ciencias Políticas y Sociales)'],
  ['u-e4', 'María Camila Pacheco', 'usuario.tres@unicesar.edu.co', 'Economía (Facultad de Ciencias Administrativas, Contables y Económicas)'],
] as const
const needs = ['Ayuda con la ecuación de búsqueda del proyecto.', 'Cómo citar fuentes en formato APA.', 'Organizar la bibliografía con un gestor.', 'Acceso a bases de datos desde casa.', 'Revisión de referencias del trabajo final.']
const extras: [number, string, 'Agendada' | 'Completada' | 'Inasistencia' | 'Cancelada'][] = [
  [3, '08:00', 'Agendada'], [3, '10:00', 'Agendada'], [4, '09:00', 'Agendada'], [5, '11:00', 'Agendada'], [6, '08:00', 'Agendada'], [7, '10:00', 'Agendada'],
  [-3, '09:00', 'Completada'], [-4, '10:00', 'Completada'], [-5, '08:00', 'Inasistencia'], [-6, '11:00', 'Completada'], [-7, '09:00', 'Cancelada'], [-9, '10:00', 'Completada'], [-10, '08:00', 'Inasistencia'], [-12, '11:00', 'Completada'],
]
const topicRows = [['t1', 'Bases de datos y catálogo', 'u-fac'], ['t3', 'Gestores bibliográficos', 'u-fac']] as const
mockAppointments.push(
  ...extras.map(([offset, time, status], i): Appointment => {
    const [uid, name, email, program] = people[i % people.length]
    const [topicId, topicName, facilitatorId] = topicRows[i % topicRows.length]
    return {
      id: `AS-2026-05${String(i + 10).padStart(2, '0')}`,
      topicId,
      topicName,
      facilitatorId,
      date: daysFromToday(offset),
      time,
      modality: i % 2 === 0 ? 'Virtual' : 'Presencial',
      requesterId: uid,
      requesterName: name,
      requesterProgram: program,
      requesterEmail: email,
      need: needs[i % needs.length],
      status,
      ...(status === 'Completada' ? { result: 'Se resolvieron las dudas y se compartieron recursos de apoyo.' } : status === 'Inasistencia' ? { result: 'El solicitante no se presentó a la cita.' } : {}),
    }
  }),
)
