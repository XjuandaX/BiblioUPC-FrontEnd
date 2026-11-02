import { endOfMonth, format, parseISO, startOfMonth, subDays, subMonths } from 'date-fns'
import { es } from 'date-fns/locale'
import type { StatsFilters } from '@/types'
import { toISODate } from './dates'

export type StatsPeriod = '30d' | '90d' | '6m' | '12m' | 'custom'

/**
 * Rango de fechas (ambas incluidas) de un periodo predefinido. Las estadísticas usan la fecha del servicio,
 * así que los periodos por meses llegan hasta el fin del mes en curso para incluir lo ya agendado.
 */
export function periodRange(period: Exclude<StatsPeriod, 'custom'>): Pick<StatsFilters, 'from' | 'to'> {
  const now = new Date()
  if (period === '30d' || period === '90d') return { from: toISODate(subDays(now, period === '30d' ? 30 : 90)), to: toISODate(now) }
  return { from: toISODate(startOfMonth(subMonths(now, period === '6m' ? 5 : 11))), to: toISODate(endOfMonth(now)) }
}

export const defaultStatsFilters = (period: Exclude<StatsPeriod, 'custom'> = '6m'): StatsFilters => ({
  ...periodRange(period),
  service: 'todos',
  userType: 'todos',
  modality: 'todas',
  status: 'todos',
  program: '',
})

/** "2026-11" → "nov 2026". */
export const monthLabel = (ym: string) => format(parseISO(`${ym}-01`), 'MMM yyyy', { locale: es })
