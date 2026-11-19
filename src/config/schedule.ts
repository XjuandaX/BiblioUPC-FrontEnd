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

/** Bloques de atención (HU-13 y HU-20): la configuración y los bloqueos se hacen por mañana o tarde completas. */
export type DayBlockId = 'manana' | 'tarde'
export interface DayBlock {
  id: DayBlockId
  label: string
  hours: string
  start: string
  end: string
}
export const DAY_BLOCKS: DayBlock[] = [
  { id: 'manana', label: 'Mañana', hours: '8:00 a. m. – 12:00 m.', start: '08:00', end: '12:00' },
  { id: 'tarde', label: 'Tarde', hours: '2:00 p. m. – 6:00 p. m.', start: '14:00', end: '18:00' },
]
export const dayBlock = (id: DayBlockId) => DAY_BLOCKS.find((b) => b.id === id)!
/** ¿El día de la semana (JS) tiene ese bloque en el horario de oficina? (el sábado solo hay mañana). */
export const hasBlock = (dow: number, b: DayBlock) => officeBlocks(dow).some(([s]) => s === b.start)
/** Horas de inicio (franjas de 1 h) que forman un bloque. */
export const blockHours = (b: DayBlock) => ALL_ADVISORY_TIMES.filter((t) => t >= b.start && t < b.end)

/**
 * Horas que se pueden pedir para una asesoría (cada 30 minutos) en un día de la semana: la sesión de 1 hora debe
 * terminar dentro del horario de oficina. Sin día elegido se usan las de lunes a viernes. El backend valida además
 * la anticipación, los festivos y el horario vigente, y responde con el motivo si la hora no sirve.
 */
export const advisoryRequestTimes = (dow?: number): string[] =>
  officeBlocks(dow === undefined || dow < 0 ? 1 : dow).flatMap(([s, e]) => {
    const out: string[] = []
    const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))
    for (let m = toMin(s); m + 60 <= toMin(e); m += 30) out.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`)
    return out
  })
