/** Facultades y programas académicos de la Universidad Popular del Cesar. */
export const faculties: Record<string, string[]> = {
  'Facultad de Ciencias Administrativas, Contables y Económicas': [
    'Contaduría Pública',
    'Administración de Empresas',
    'Comercio Internacional',
    'Administración de Empresas Turísticas y Hoteleras',
    'Economía',
  ],
  'Facultad de Ingenierías y Tecnológicas': [
    'Ingeniería de Sistemas',
    'Ingeniería Electrónica',
    'Ingeniería Ambiental y Sanitaria',
    'Ingeniería Agroindustrial',
  ],
  'Facultad de Derecho, Ciencias Políticas y Sociales': ['Derecho', 'Psicología', 'Sociología'],
  'Facultad de Ciencias de la Salud': ['Instrumentación Quirúrgica', 'Enfermería', 'Fisioterapia'],
  'Facultad de Educación': [
    'Licenciatura en Ciencias Naturales y Educación Ambiental',
    'Licenciatura en Literatura y Lengua Castellana',
    'Licenciatura en Matemáticas',
    'Licenciatura en Español e Ingles',
    'Licenciatura en Educación Física, Recreación y Deportes',
  ],
  'Facultad de Ciencias Básicas': ['Microbiología'],
  'Facultad de Bellas Artes': ['Licenciatura en Artes', 'Música'],
}

export const facultyNames = Object.keys(faculties)

/** Facultad a la que pertenece un programa ('' si no está en la lista). */
export const facultyOf = (program: string) => facultyNames.find((f) => faculties[f].includes(program)) ?? ''

/** Semestres que se pueden elegir en el perfil (el backend acepta 1 a 99 o un periodo "2026-1"). */
export const semesters = Array.from({ length: 10 }, (_, i) => String(i + 1))

/** Nivel de formación del solicitante de una asesoría (`education_level`). */
/** Sedes de la Universidad (`campus` del backend). */
export const campuses = [
  { value: 'VALLEDUPAR', label: 'Valledupar' },
  { value: 'AGUACHICA', label: 'Aguachica' },
] as const
export const campusLabel = (v?: string) => campuses.find((c) => c.value === v)?.label ?? ''

export const educationLevels = [
  { value: 'UNDERGRADUATE', label: 'Pregrado' },
  { value: 'POSTGRADUATE', label: 'Posgrado' },
  { value: 'OTHER', label: 'Otro' },
] as const
export const educationLevelLabel = (v?: string) => educationLevels.find((l) => l.value === v)?.label ?? ''
