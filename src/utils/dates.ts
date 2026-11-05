import { addDays, format, isValid, parseISO, startOfWeek } from 'date-fns'
import { es } from 'date-fns/locale'

export const toISODate = (d: Date) => format(d, 'yyyy-MM-dd')
export const today = () => toISODate(new Date())
export const daysFromToday = (n: number) => toISODate(addDays(new Date(), n))
export const addDaysISO = (iso: string, n: number) => toISODate(addDays(parseISO(iso), n))
export const mondayOf = (d: Date | string) =>
  toISODate(startOfWeek(typeof d === 'string' ? parseISO(d) : d, { weekStartsOn: 1 }))

/** Formatea una fecha ISO; si viene vacía o no es válida devuelve "—" en lugar de lanzar "Invalid time value". */
const safe = (iso: string | null | undefined, pattern: string) => {
  if (!iso) return '—'
  const d = parseISO(iso)
  return isValid(d) ? format(d, pattern, { locale: es }) : '—'
}
export const fmt = (iso: string, pattern = "d 'de' MMMM, yyyy") => safe(iso, pattern)
export const fmtShort = (iso: string) => safe(iso, 'd MMM yyyy')
export const fmtDateTime = (iso: string) => safe(iso, 'd MMM yyyy, h:mm a')
export const weekdayName = (iso: string) => safe(iso, 'EEEE')

export const timeToMinutes = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}
export const minutesToTime = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

/** Formato 12 h legible: 14:00 → 2:00 p. m. */
export const fmtTime = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h >= 12 ? 'p. m.' : 'a. m.'}`
}

/** ¿Se solapan [aStart,aEnd) y [bStart,bEnd)? (HH:mm) */
export const overlaps = (aStart: string, aEnd: string, bStart: string, bEnd: string) =>
  timeToMinutes(aStart) < timeToMinutes(bEnd) && timeToMinutes(bStart) < timeToMinutes(aEnd)
