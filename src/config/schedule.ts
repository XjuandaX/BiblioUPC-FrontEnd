/** Franjas de 2 h usadas en las cuadrículas de disponibilidad de espacios. */
export const SPACE_SLOTS: [string, string][] = [
  ['08:00', '10:00'],
  ['10:00', '12:00'],
  ['12:00', '14:00'],
  ['14:00', '16:00'],
  ['16:00', '18:00'],
  ['18:00', '20:00'],
]

export const slotKey = (start: string, end: string) => `${start}-${end}`

/** Días visibles en las cuadrículas semanales (lunes a sábado). */
export const WEEK_DAYS = 6
