import type { ResourceResult } from '@/types'

/** Resultados de ejemplo: solo ilustran la interfaz; no existe integración real. */
export const mockResources: ResourceResult[] = [
  { id: 'r1', title: 'Introducción a la metodología de la investigación (ejemplo)', author: 'Autor Ficticio A.', type: 'Libro', source: 'Fuente de ejemplo', description: 'Resultado ilustrativo sobre fundamentos de investigación científica y diseño de proyectos.' },
  { id: 'r2', title: 'Aprendizaje colaborativo en educación superior (ejemplo)', author: 'Autora Ficticia B.', type: 'Artículo', source: 'Base de datos de ejemplo', description: 'Resultado ilustrativo de un artículo de revista indexada sobre estrategias de aprendizaje.' },
  { id: 'r3', title: 'Análisis de datos con herramientas abiertas (ejemplo)', author: 'Autor Ficticio C.', type: 'Tesis', source: 'Repositorio de ejemplo', description: 'Resultado ilustrativo de un trabajo de grado con metodología cuantitativa.' },
  { id: 'r4', title: 'Guía de citación y estilo editorial (ejemplo)', author: 'Equipo de la Biblioteca (demo)', type: 'Recurso académico', source: 'Guías de ejemplo', description: 'Resultado ilustrativo de una guía para citar y referenciar fuentes.' },
  { id: 'r5', title: 'Colección multidisciplinar de revistas (ejemplo)', author: 'Proveedor ficticio', type: 'Base de datos', source: 'Suscripción de ejemplo', description: 'Resultado ilustrativo de una base de datos académica suscrita.' },
  { id: 'r6', title: 'Fundamentos de ingeniería de software (ejemplo)', author: 'Autor Ficticio D.', type: 'Libro', source: 'Fuente de ejemplo', description: 'Resultado ilustrativo de un texto guía para cursos de programación.' },
]

/** Guía de autoarchivo de ejemplo (HU-11). En modo API sale del contenido `autoarchivo` del backend. */
export const mockSelfArchiveGuide = {
  title: 'Guía de autoarchivo en el Repositorio Institucional (ejemplo)',
  body: `1. Prepara tu documento final en PDF/A, sin contraseña y con las firmas de aprobación.
2. Reúne los metadatos: título, autores, director, programa, año, resumen y palabras clave (español e inglés).
3. Firma la licencia de uso y autorización de publicación.
4. Ingresa al Repositorio Institucional con tu cuenta, elige la colección de tu programa y carga el archivo.
5. La Biblioteca revisa el depósito y te avisa por correo cuando quede publicado.

Formatos aceptados: PDF/A para el documento; ZIP para anexos (máximo 100 MB).`,
  updatedAt: new Date().toISOString(),
}
