import type { ManagedResource, ResourceCategory } from '@/types'

/** Categorías y recursos de EJEMPLO (solo modo mock): ilustran la interfaz, no son las suscripciones reales. */
export const mockResourceCategories: ResourceCategory[] = [
  { id: 'rc1', name: 'Bases de datos suscritas (ejemplo)', description: 'Colecciones académicas a las que la Universidad está suscrita.', order: 0 },
  { id: 'rc2', name: 'Recursos institucionales (ejemplo)', description: 'Plataformas propias de la Universidad.', order: 1 },
]

export const mockManagedResources: ManagedResource[] = [
  { id: 'r1', categoryId: 'rc1', categoryName: 'Bases de datos suscritas (ejemplo)', name: 'Colección multidisciplinar de revistas (ejemplo)', description: 'Resultado ilustrativo de una base de datos académica suscrita.', url: 'https://www.unicesar.edu.co', requiresLogin: false, active: true, order: 0 },
  { id: 'r2', categoryId: 'rc1', categoryName: 'Bases de datos suscritas (ejemplo)', name: 'Libros electrónicos de ingeniería (ejemplo)', description: 'Resultado ilustrativo de una plataforma de libros electrónicos.', url: 'https://www.unicesar.edu.co', requiresLogin: false, active: true, order: 1 },
  { id: 'r3', categoryId: 'rc2', categoryName: 'Recursos institucionales (ejemplo)', name: 'Guía de citación y estilo editorial (ejemplo)', description: 'Resultado ilustrativo de una guía para citar y referenciar fuentes.', url: 'https://www.unicesar.edu.co', requiresLogin: false, active: true, order: 0 },
  { id: 'r4', categoryId: 'rc2', categoryName: 'Recursos institucionales (ejemplo)', name: 'Plataforma retirada (ejemplo)', description: 'Recurso inactivo: no se muestra en el portal.', url: 'https://www.unicesar.edu.co', requiresLogin: false, active: false, order: 1 },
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
