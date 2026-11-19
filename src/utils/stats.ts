import { format, parseISO, startOfMonth, subDays, subMonths } from 'date-fns'
import { es } from 'date-fns/locale'
import type { StatsFilters } from '@/types'
import { toISODate } from './dates'

export type StatsPeriod = '30d' | '90d' | '6m' | '12m' | 'custom'

/**
 * Rango de fechas (ambas incluidas) de un periodo predefinido, hasta hoy. Un servicio que aún no ocurre
 * no cuenta como uso: el backend recorta `to` a hoy y responde 400 si `from` es futuro.
 */
export function periodRange(period: Exclude<StatsPeriod, 'custom'>): Pick<StatsFilters, 'from' | 'to'> {
  const now = new Date()
  if (period === '30d' || period === '90d') return { from: toISODate(subDays(now, period === '30d' ? 30 : 90)), to: toISODate(now) }
  return { from: toISODate(startOfMonth(subMonths(now, period === '6m' ? 5 : 11))), to: toISODate(now) }
}

export const defaultStatsFilters = (period: Exclude<StatsPeriod, 'custom'> = '6m'): StatsFilters => ({
  ...periodRange(period),
  service: 'todos',
  userType: 'todos',
  modality: 'todas',
  status: 'todos',
  program: '',
})

/** "2026-1" → "2026-1 (ene–jun)"; "2026-2" → "2026-2 (jul–dic)". */
export const semesterLabel = (s: string) => (/^\d{4}-1$/.test(s) ? `${s} (ene–jun)` : /^\d{4}-2$/.test(s) ? `${s} (jul–dic)` : s)

/** "2026-11" → "nov 2026". */
export const monthLabel = (ym: string) => format(parseISO(`${ym}-01`), 'MMM yyyy', { locale: es })
