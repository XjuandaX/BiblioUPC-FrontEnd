import type { ActivityItem } from '@/types'
import { daysFromToday } from '@/utils/dates'

/** Actividades de EJEMPLO (títulos y descripciones ilustrativos). */
export const mockActivities: ActivityItem[] = [
  // Próximas
  { id: 'a1', title: 'Introducción a las normas de citación', description: 'Conoce las principales normas para estructurar y citar tus trabajos académicos sin incurrir en plagio. Incluye ejemplos prácticos y espacio para preguntas.', date: daysFromToday(10), time: '10:00', place: 'Auditorio Julio Villazón Baquero' },
  { id: 'a2', title: 'Estrategias de búsqueda avanzada', description: 'Aprende a formular ecuaciones de búsqueda y a gestionar referencias en bases de datos académicas.', date: daysFromToday(13), time: '15:00', place: 'Sala Talento Tech' },
  { id: 'a3', title: 'Gestores bibliográficos', description: 'Optimiza el almacenamiento de tus fuentes y la generación automática de bibliografía.', date: daysFromToday(17), time: '09:00', place: 'Biblioteca' },
  { id: 'a4', title: 'Conversatorio de lectura y escritura académica', description: 'Espacio abierto para compartir experiencias y buenas prácticas de escritura académica.', date: daysFromToday(22), time: '14:00', place: 'Auditorio IPS' },
  // Realizadas (historial)
  { id: 'h1', title: 'Taller de bases de datos académicas', description: 'Taller práctico sobre el uso de bases de datos suscritas por la Universidad.', date: daysFromToday(-12), time: '09:00', place: 'Sala Talento Tech', summary: 'Asistieron estudiantes de varios programas. Se practicaron búsquedas guiadas y se resolvieron dudas de acceso.' },
  { id: 'h2', title: 'Charla sobre propiedad intelectual', description: 'Charla introductoria sobre derechos de autor y uso responsable de la información.', date: daysFromToday(-25), time: '10:00', place: 'Auditorio IPS', summary: 'Se presentaron los conceptos básicos de derechos de autor y ejemplos de citación correcta.' },
  { id: 'h3', title: 'Jornada de bienvenida a nuevos estudiantes', description: 'Recorrido por los servicios y recursos de la Biblioteca.', date: daysFromToday(-40), time: '08:00', place: 'Biblioteca', summary: 'Recorrido por las instalaciones y presentación de los servicios disponibles.' },
  { id: 'h4', title: 'Encuentro de semilleros de investigación', description: 'Encuentro para compartir avances y recursos de investigación.', date: daysFromToday(-60), time: '15:00', place: 'Auditorio Julio Villazón Baquero', summary: 'Los semilleros presentaron sus líneas de trabajo y se orientó sobre la búsqueda de fuentes.' },
]

const titles = ['Taller de lectura crítica', 'Charla sobre ciencia abierta', 'Capacitación en gestores de referencias', 'Conversatorio con autores', 'Jornada de acceso a bases de datos', 'Taller de escritura de artículos', 'Muestra de recursos digitales', 'Club de lectura', 'Introducción a la investigación', 'Feria del libro universitario', 'Taller de búsqueda de patentes', 'Charla sobre integridad académica']
const places = ['Auditorio Julio Villazón Baquero', 'Auditorio IPS', 'Sala Talento Tech', 'Biblioteca']
const offsets = [25, 28, 32, 35, 40, 45, -70, -80, -90, -100, -110, -125]
mockActivities.push(
  ...titles.map((title, i) => ({
    id: `ax${i + 1}`,
    title,
    description: 'Actividad de ejemplo para probar listas, filtros y paginación.',
    date: daysFromToday(offsets[i]),
    time: ['08:00', '09:00', '10:00', '14:00', '15:00', '16:00'][i % 6],
    place: places[i % places.length],
    ...(offsets[i] < 0 ? { summary: 'Resumen de ejemplo de una actividad ya realizada.' } : {}),
  })),
)
