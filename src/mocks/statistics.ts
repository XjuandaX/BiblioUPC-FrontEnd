import { eachMonthOfInterval, format, parseISO } from 'date-fns'
import type { StatsFilters, StatsPoint, StatsReport } from '@/types'

/**
 * Datos MOCK con la misma forma que `GET /statistics/summary/`. Las cifras se generan con una fórmula
 * fija para que los filtros tengan un efecto visible.
 */
export function buildMockStats(filters: StatsFilters): StatsReport {
  const months = eachMonthOfInterval({ start: parseISO(filters.from), end: parseISO(filters.to) })
  const services = [
    { key: 'capacitacion', label: 'Capacitación', base: 11 },
    { key: 'asesoria', label: 'Asesoría', base: 20 },
    { key: 'espacio', label: 'Reserva de espacio', base: 57 },
    { key: 'tablet', label: 'Préstamo de tablet', base: 35 },
  ].filter((s) => filters.service === 'todos' || filters.service === s.key)
  const factor = (filters.userType === 'todos' ? 1 : 0.4) * (filters.modality === 'todas' ? 1 : 0.6) * (filters.status === 'todos' ? 1 : 0.3) * (filters.program ? 0.15 : 1)
  const scale = (n: number) => Math.round(n * factor)

  const byMonth: StatsPoint[] = months.map((m, i) => ({ label: format(m, 'yyyy-MM'), value: scale(services.reduce((a, s) => a + s.base, 0) * (0.7 + ((i * 37) % 10) / 20)) }))
  const total = byMonth.reduce((a, p) => a + p.value, 0)
  const split = (labels: string[], weights: number[]): StatsPoint[] => {
    const sum = weights.reduce((a, b) => a + b, 0)
    return labels.map((label, i) => ({ label, value: Math.round((total * weights[i]) / sum) })).filter((p) => p.value > 0)
  }

  return {
    from: filters.from,
    to: filters.to,
    total,
    byMonth: total ? byMonth : [],
    byService: split(services.map((s) => s.label), services.map((s) => s.base)),
    byStatus: split(['Finalizada', 'Aprobada', 'Pendiente', 'Cancelada', 'Rechazada'], [52, 18, 12, 10, 8]),
    byUserType: split(['Estudiante', 'Docente', 'Administrativo', 'No informado'], [70, 18, 7, 5]),
    byProgram: split(['Ingeniería de Sistemas', 'Derecho', 'Contaduría Pública', 'Enfermería', 'Psicología', 'No informado'], [24, 18, 15, 12, 10, 6]),
    byModality: split(['Presencial', 'Virtual'], [78, 22]),
    message: total ? undefined : 'No hay resultados para los filtros seleccionados.',
  }
}
