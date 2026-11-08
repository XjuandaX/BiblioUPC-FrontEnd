/** Tipos de espacio que se ofrecen en el catálogo (HU-16). */
export const spaceKinds = ['Sala de estudio', 'Sala de reuniones', 'Sala multimedia', 'Cubículo', 'Laboratorio']

/** Ubicaciones posibles de un espacio: solo los dos pisos de la Biblioteca. */
export const spaceLocations = ['Biblioteca piso 1', 'Biblioteca piso 2']

/** Códigos que el backend espera en `kind` y `location`: si recibe el nombre en español responde 400. */
export const spaceKindCodes: Record<string, string> = {
  'Sala de estudio': 'STUDY_ROOM',
  'Sala de reuniones': 'MEETING_ROOM',
  'Sala multimedia': 'MULTIMEDIA_ROOM',
  Cubículo: 'CUBICLE',
  Laboratorio: 'LABORATORY',
}
export const spaceLocationCodes: Record<string, string> = {
  'Biblioteca piso 1': 'LIBRARY_FLOOR_1',
  'Biblioteca piso 2': 'LIBRARY_FLOOR_2',
}

/** Límites de la descripción del espacio (caracteres). */
export const SPACE_DESCRIPTION_MIN = 12
export const SPACE_DESCRIPTION_MAX = 300
