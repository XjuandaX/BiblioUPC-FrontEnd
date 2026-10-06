import { addDays, format, parseISO, startOfWeek } from 'date-fns'
import { es } from 'date-fns/locale'

export const toISODate = (d: Date) => format(d, 'yyyy-MM-dd')
export const today = () => toISODate(new Date())
export const daysFromToday = (n: number) => toISODate(addDays(new Date(), n))
export const addDaysISO = (iso: string, n: number) => toISODate(addDays(parseISO(iso), n))
export const mondayOf = (d: Date | string) =>
  toISODate(startOfWeek(typeof d === 'string' ? parseISO(d) : d, { weekStartsOn: 1 }))

export const fmt = (iso: string, pattern = "d 'de' MMMM, yyyy") => format(parseISO(iso), pattern, { locale: es })
export const fmtShort = (iso: string) => format(parseISO(iso), 'd MMM yyyy', { locale: es })
export const fmtDateTime = (iso: string) => format(parseISO(iso), 'd MMM yyyy, h:mm a', { locale: es })
export const weekdayName = (iso: string) => format(parseISO(iso), 'EEEE', { locale: es })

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
