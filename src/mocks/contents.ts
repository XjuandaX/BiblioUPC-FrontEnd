import type { ContentItem } from '@/types'
import { daysFromToday } from '@/utils/dates'

export const mockContents: ContentItem[] = [
  { id: 'c1', title: 'Asesorías especializadas y agenda', type: 'Servicio', status: 'Publicado', location: 'Sección Servicios', body: 'Agenda asesorías personalizadas con el equipo del CRAI.', updatedAt: daysFromToday(-12), order: 1 },
  { id: 'c2', title: 'Reserva de salas de estudio y cubículos', type: 'Servicio', status: 'Publicado', location: 'Sección Servicios', body: 'Consulta la disponibilidad y reserva tu espacio.', updatedAt: daysFromToday(-9), order: 2 },
  { id: 'c3', title: 'Préstamo de tablets', type: 'Servicio', status: 'Publicado', location: 'Sección Servicios', body: 'Dispositivos portátiles para apoyo académico dentro del campus.', updatedAt: daysFromToday(-7), order: 3 },
  { id: 'c4', title: 'Mantenimiento preventivo (aviso de ejemplo)', type: 'Aviso', status: 'Publicado', location: 'Banner informativo', body: 'Aviso ilustrativo sobre mantenimiento programado de un espacio.', updatedAt: daysFromToday(-2), order: 4 },
  { id: 'c5', title: 'Convocatoria de taller de citación (ejemplo)', type: 'Informativo', status: 'Borrador', location: 'Agenda de actividades', body: 'Dirigido a estudiantes de pregrado y posgrado. Aprende la correcta citación y referenciación.', updatedAt: daysFromToday(-1), order: 5 },
  { id: 'c6', title: 'Guía rápida del catálogo (ejemplo)', type: 'Informativo', status: 'Publicado', location: 'Recursos y guías', body: 'Cómo consultar el catálogo bibliográfico paso a paso.', updatedAt: daysFromToday(-20), order: 6 },
  { id: 'c7', title: 'Horario especial (aviso de ejemplo)', type: 'Aviso', status: 'Oculto', location: 'Banner de alertas', body: 'Aviso ilustrativo de horario especial por fecha festiva.', updatedAt: daysFromToday(-30), order: 7 },
]
