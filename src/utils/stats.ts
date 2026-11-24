import { format, parseISO, startOfMonth, subDays, subMonths } from 'date-fns'
import { es } from 'date-fns/locale'
import type { StatsFilters } from '@/types'
import { toISODate } from './dates'

export type StatsPeriod = 'semana' | 'mes' | 'trimestre' | 'semestre' | 'anio' | 'custom'

export const STATS_PERIODS: [Exclude<StatsPeriod, 'custom'>, string][] = [
  ['semana', 'Semana'],
  ['mes', 'Mes'],
  ['trimestre', 'Trimestre'],
  ['semestre', 'Semestre'],
  ['anio', 'Año'],
]

/** Rango máximo que acepta `/statistics/summary/` (`MAX_RANGE_DAYS` del backend: dos años). */
export const STATS_MAX_RANGE_DAYS = 731

/**
 * Rango de fechas (ambas incluidas) de un periodo predefinido, hasta hoy. Un servicio que aún no ocurre
 * no cuenta como uso: el backend recorta `to` a hoy y responde 400 si `from` es futuro.
 * Semana: los últimos 7 días. Mes: los últimos 30 días. Trimestre, semestre y año: los últimos 3, 6 y 12 meses
 * calendario, contando el actual.
 */
export function periodRange(period: Exclude<StatsPeriod, 'custom'>): Pick<StatsFilters, 'from' | 'to'> {
  const now = new Date()
  if (period === 'semana') return { from: toISODate(subDays(now, 6)), to: toISODate(now) }
  if (period === 'mes') return { from: toISODate(subDays(now, 30)), to: toISODate(now) }
  const months = { trimestre: 3, semestre: 6, anio: 12 }[period]
  return { from: toISODate(startOfMonth(subMonths(now, months - 1))), to: toISODate(now) }
}

export const defaultStatsFilters = (period: Exclude<StatsPeriod, 'custom'> = 'semestre'): StatsFilters => ({
  ...periodRange(period),
  service: 'todos',
  userType: 'todos',
  modality: 'todas',
  status: 'todos',
  program: '',
  faculty: '',
  campus: '',
})

/** "2026-1" → "2026-1 (ene–jun)"; "2026-2" → "2026-2 (jul–dic)". */
export const semesterLabel = (s: string) => (/^\d{4}-1$/.test(s) ? `${s} (ene–jun)` : /^\d{4}-2$/.test(s) ? `${s} (jul–dic)` : s)

/** "2026-11" → "nov 2026". */
export const monthLabel = (ym: string) => format(parseISO(`${ym}-01`), 'MMM yyyy', { locale: es })
