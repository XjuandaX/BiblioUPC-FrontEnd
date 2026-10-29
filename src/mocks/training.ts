import type { TrainingLine, TrainingRequest } from '@/types'
import { daysFromToday } from '@/utils/dates'

export const mockTrainingLines: TrainingLine[] = [
  { id: 'l1', name: 'Búsqueda y recuperación de información', description: 'Estrategias de búsqueda en catálogos y bases de datos académicas.', active: true, durationHours: 2, modality: 'Presencial' },
  { id: 'l2', name: 'Normas de citación y referenciación', description: 'Estructura de citas y listas de referencias; prevención del plagio.', active: true, durationHours: 2, modality: 'Virtual' },
  { id: 'l3', name: 'Gestores bibliográficos', description: 'Organización de fuentes y generación automática de bibliografía.', active: true, durationHours: 3, modality: 'Presencial' },
  { id: 'l4', name: 'Publicación científica', description: 'Selección de revistas, criterios de indexación y buenas prácticas.', active: true, durationHours: 2, modality: 'Virtual' },
  { id: 'l5', name: 'Alfabetización digital (en revisión)', description: 'Línea en construcción; aún no disponible para solicitudes.', active: false, durationHours: 1, modality: 'Presencial' },
]

export const mockTrainingRequests: TrainingRequest[] = [
  { id: 'CP-2026-0205', requesterId: 'u-est', requesterName: 'Valentina Ríos Mendoza', lineId: 'l1', lineName: 'Búsqueda y recuperación de información', modality: 'Presencial', date: daysFromToday(12), time: '15:00', objective: 'Aprender a buscar fuentes para el proyecto de grado.', group: 'Seminario de investigación', participants: 25, status: 'Aprobada', assignee: 'Andrés Quintero' },
  { id: 'CP-2026-0206', requesterId: 'u-e4', requesterName: 'María Camila Pacheco', lineId: 'l3', lineName: 'Gestores bibliográficos', modality: 'Presencial', date: daysFromToday(8), time: '10:00', objective: 'Capacitar al semillero en la gestión de referencias.', group: 'Semillero de Investigación Cultura Digital', participants: 18, status: 'Pendiente' },
  { id: 'CP-2026-0207', requesterId: 'u-e2', requesterName: 'Laura Sofía Peña', lineId: 'l2', lineName: 'Normas de citación y referenciación', modality: 'Virtual', date: daysFromToday(6), time: '09:00', objective: 'Revisar normas de citación antes de entregar un informe.', group: 'Metodología', participants: 30, status: 'En revisión' },
  { id: 'CP-2026-0208', requesterId: 'u-e4', requesterName: 'María Camila Pacheco', lineId: 'l4', lineName: 'Publicación científica', modality: 'Virtual', date: daysFromToday(20), time: '14:00', objective: 'Orientar a estudiantes de posgrado en selección de revistas.', group: 'Maestría en Educación', participants: 12, status: 'Pendiente' },
  { id: 'CP-2026-0209', requesterId: 'u-e3', requesterName: 'Daniel Felipe Orozco', lineId: 'l1', lineName: 'Búsqueda y recuperación de información', modality: 'Presencial', date: daysFromToday(-9), time: '08:00', objective: 'Taller de bases de datos.', group: 'Curso de Metodología de la Investigación', participants: 40, status: 'Completada', assignee: 'Marcela Rojas Villero', result: 'Asistieron 36 participantes.' },
  { id: 'CP-2026-0210', requesterId: 'u-e5', requesterName: 'Santiago Rangel Arzuaga', lineId: 'l2', lineName: 'Normas de citación y referenciación', modality: 'Virtual', date: daysFromToday(-3), time: '16:00', objective: 'Capacitación para personal administrativo.', group: 'Dirección Administrativa', participants: 8, status: 'Rechazada', decisionReason: 'Fecha sin cobertura de facilitadores; se sugiere reprogramar.' },
]
