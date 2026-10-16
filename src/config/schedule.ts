/**
 * Horario de oficina de la Biblioteca (aplica a asesorías y espacios):
 * lunes a viernes 8:00–12:00 y 14:00–18:00 (12:00–14:00 bloqueado); sábados 8:00–12:00; domingo cerrado.
 * Los días son JS: 0=domingo … 6=sábado.
 */
const WEEKDAY_BLOCKS: [string, string][] = [['08:00', '12:00'], ['14:00', '18:00']]
const SATURDAY_BLOCKS: [string, string][] = [['08:00', '12:00']]

export const officeBlocks = (dow: number): [string, string][] =>
  dow >= 1 && dow <= 5 ? WEEKDAY_BLOCKS : dow === 6 ? SATURDAY_BLOCKS : []

/** ¿La franja [start, end) cae completamente dentro de un bloque del horario de oficina? */
export const isOfficeSlot = (dow: number, start: string, end: string) =>
  officeBlocks(dow).some(([s, e]) => start >= s && end <= e)

/** Horas de inicio (franjas de 1 h) de asesorías para un día de la semana. */
export const advisoryStartTimes = (dow: number): string[] =>
  officeBlocks(dow).flatMap(([s, e]) => {
    const out: string[] = []
    for (let h = Number(s.slice(0, 2)); h < Number(e.slice(0, 2)); h++) out.push(`${String(h).padStart(2, '0')}:00`)
    return out
  })

/** Todas las horas de inicio posibles en la cuadrícula semanal de asesorías (lunes a sábado). */
export const ALL_ADVISORY_TIMES = advisoryStartTimes(1)

/** Franjas de 2 h usadas en las cuadrículas de disponibilidad de espacios. */
export const SPACE_SLOTS: [string, string][] = [
  ['08:00', '10:00'],
  ['10:00', '12:00'],
  ['12:00', '14:00'],
  ['14:00', '16:00'],
  ['16:00', '18:00'],
]

export const slotKey = (start: string, end: string) => `${start}-${end}`

/** Días visibles en las cuadrículas semanales (lunes a sábado). */
export const WEEK_DAYS = 6
