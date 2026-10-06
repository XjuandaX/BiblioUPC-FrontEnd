import type { ActivityItem, ResourceResult } from '@/types'
import { daysFromToday } from '@/utils/dates'

/** Resultados de ejemplo: solo ilustran la interfaz; no existe integración real. */
export const mockResources: ResourceResult[] = [
  { id: 'r1', title: 'Introducción a la metodología de la investigación (ejemplo)', author: 'Autor Ficticio A.', type: 'Libro', source: 'Fuente de ejemplo', description: 'Resultado ilustrativo sobre fundamentos de investigación científica y diseño de proyectos.' },
  { id: 'r2', title: 'Aprendizaje colaborativo en educación superior (ejemplo)', author: 'Autora Ficticia B.', type: 'Artículo', source: 'Base de datos de ejemplo', description: 'Resultado ilustrativo de un artículo de revista indexada sobre estrategias de aprendizaje.' },
  { id: 'r3', title: 'Análisis de datos con herramientas abiertas (ejemplo)', author: 'Autor Ficticio C.', type: 'Tesis', source: 'Repositorio de ejemplo', description: 'Resultado ilustrativo de un trabajo de grado con metodología cuantitativa.' },
  { id: 'r4', title: 'Guía de citación y estilo editorial (ejemplo)', author: 'Equipo CRAI (demo)', type: 'Recurso académico', source: 'Guías de ejemplo', description: 'Resultado ilustrativo de una guía para citar y referenciar fuentes.' },
  { id: 'r5', title: 'Colección multidisciplinar de revistas (ejemplo)', author: 'Proveedor ficticio', type: 'Base de datos', source: 'Suscripción de ejemplo', description: 'Resultado ilustrativo de una base de datos académica suscrita.' },
  { id: 'r6', title: 'Fundamentos de ingeniería de software (ejemplo)', author: 'Autor Ficticio D.', type: 'Libro', source: 'Fuente de ejemplo', description: 'Resultado ilustrativo de un texto guía para cursos de programación.' },
]

export const mockActivities: ActivityItem[] = [
  { id: 'a1', title: 'Introducción a las normas de citación', description: 'Conoce las principales normas para estructurar y citar tus trabajos académicos sin incurrir en plagio.', date: daysFromToday(10), time: '10:00', modality: 'Virtual' },
  { id: 'a2', title: 'Estrategias de búsqueda avanzada', description: 'Aprende a formular ecuaciones de búsqueda y gestionar referencias en bases de datos académicas.', date: daysFromToday(13), time: '15:00', modality: 'Presencial', place: 'Sala de capacitación (demo)' },
  { id: 'a3', title: 'Gestores bibliográficos', description: 'Optimiza el almacenamiento de tus fuentes y la generación automática de bibliografía.', date: daysFromToday(17), time: '09:00', modality: 'Presencial', place: 'Sala de capacitación (demo)' },
]
