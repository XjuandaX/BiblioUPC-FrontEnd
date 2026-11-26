import type { AdvisoryTopic, Appointment, AppointmentStatus, Modality } from '@/types'
import { daysFromToday } from '@/utils/dates'

/** Temas de ejemplo (modo demostración). Ya no tienen jornadas: la Biblioteca asigna la fecha al aprobar. */
export const mockAdvisoryTopics: AdvisoryTopic[] = [
  { id: 't1', name: 'Bases de datos y catálogo', description: 'Búsqueda en bases de datos académicas y en el catálogo bibliográfico.', icon: 'database', active: true },
  { id: 't2', name: 'Normas de citación', description: 'Aplicación de normas de citación y estilo editorial.', icon: 'quote', active: true },
  { id: 't3', name: 'Gestores bibliográficos', description: 'Organización de referencias con gestores bibliográficos.', icon: 'bookmark', active: true },
  { id: 't4', name: 'Publicación científica', description: 'Selección de revistas indexadas y criterios de publicación.', icon: 'file-text', active: false },
]

/** Asesoría de ejemplo con quién la pidió y quién la atiende (solo en memoria). */
export type MockAppointment = Appointment & { requesterId: string; facilitatorId?: string }

const people = [
  ['u-est', 'Valentina Ríos Mendoza', 'estudiante.demo@unicesar.edu.co', 'Ingeniería de Sistemas', 'Facultad de Ingenierías y Tecnológicas'],
  ['u-e2', 'Laura Sofía Peña', 'usuario.uno@unicesar.edu.co', 'Enfermería', 'Facultad de Ciencias de la Salud'],
  ['u-e3', 'Daniel Felipe Orozco', 'usuario.dos@unicesar.edu.co', 'Derecho', 'Facultad de Derecho, Ciencias Políticas y Sociales'],
  ['u-e4', 'María Camila Pacheco', 'usuario.tres@unicesar.edu.co', 'Economía', 'Facultad de Ciencias Administrativas, Contables y Económicas'],
] as const
const needs = ['Búsqueda de literatura para el proyecto de grado.', 'Cómo citar fuentes en formato APA.', 'Organizar la bibliografía con un gestor.', 'Acceso a bases de datos desde casa.', 'Revisión de referencias del trabajo final.']

/** [días desde hoy, hora, estado, modalidad] — las pendientes solo tienen fecha deseada. */
const rows: [number, string, AppointmentStatus, Modality][] = [
  [4, '09:00', 'Pendiente', 'Virtual'],
  [5, '10:00', 'Pendiente', 'Presencial'],
  [6, '14:00', 'Pendiente', 'Virtual'],
  [0, '09:00', 'Aprobada', 'Virtual'],
  [0, '10:00', 'Aprobada', 'Presencial'],
  [1, '10:00', 'Aprobada', 'Virtual'],
  [3, '08:00', 'Aprobada', 'Presencial'],
  [-2, '08:00', 'Completada', 'Virtual'],
  [-3, '09:00', 'Completada', 'Presencial'],
  [-5, '08:00', 'Inasistencia', 'Virtual'],
  [-4, '10:00', 'Rechazada', 'Presencial'],
  [-6, '11:00', 'Cancelada', 'Virtual'],
]

export const mockAppointments: MockAppointment[] = rows.map(([offset, time, status, modality], i) => {
  const [requesterId, name, email, program, faculty] = people[i % people.length]
  const topic = mockAdvisoryTopics[i % 3]
  const approved = status !== 'Pendiente' && status !== 'Rechazada' && !(status === 'Cancelada')
  const date = daysFromToday(offset)
  return {
    id: `AS-2026-04${String(i + 10).padStart(2, '0')}`,
    requestId: 900 + i,
    requesterId,
    facilitatorId: approved ? (i % 2 ? 'u-f2' : 'u-fac') : undefined,
    topicId: topic.id,
    topicName: topic.name,
    status,
    modality,
    need: needs[i % needs.length],
    desiredDate: date,
    desiredTime: time,
    date: approved ? date : '',
    time: approved ? time : '',
    endTime: approved ? `${String(Number(time.slice(0, 2)) + 1).padStart(2, '0')}:00` : '',
    facilitatorName: approved ? (i % 2 ? 'Marcela Rojas Villero' : 'Andrés Quintero') : undefined,
    virtualLink: approved && modality === 'Virtual' ? 'https://meet.google.com/abc-defg-hij' : undefined,
    educationLevel: 'UNDERGRADUATE',
    faculty,
    program,
    semester: String(3 + (i % 6)),
    subject: 'Trabajo de grado',
    groupSize: i % 3 === 0 ? 2 : 1,
    members: i % 3 === 0 ? ['Luis Gómez'] : [],
    requester: { name, email, userType: 'Estudiante', phone: '3001234567' },
    attended: status === 'Completada' ? true : status === 'Inasistencia' ? false : null,
    // Unas completadas ya calificadas por el usuario y otras pendientes de calificar.
    qualityRating: status === 'Completada' && i % 2 ? 5 : null,
    result: status === 'Completada' ? 'Se resolvieron las dudas y se compartieron recursos de apoyo.' : undefined,
    reason: status === 'Rechazada' ? 'Para ese tema conviene solicitar una capacitación grupal.' : status === 'Cancelada' ? 'Cancelada por el usuario.' : undefined,
    createdAt: new Date(Date.now() - (10 - i) * 86_400_000).toISOString(),
  }
})
