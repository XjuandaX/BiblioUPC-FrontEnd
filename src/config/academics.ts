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
