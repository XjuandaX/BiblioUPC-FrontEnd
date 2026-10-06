import type { StatsFilters, StatsReport } from '@/types'

/**
 * Datos MOCK. `factor` simula el efecto de los filtros; el backend real deberá
 * devolver un StatsReport con la misma forma.
 */
export function buildMockStats(filters: StatsFilters): StatsReport {
  const periodFactor = { '30d': 0.4, '90d': 0.75, semestre: 1 }[filters.period]
  const f = (n: number) => Math.round(n * periodFactor)

  const services = [
    { key: 'capacitacion', name: 'Capacitaciones', base: 64 },
    { key: 'asesoria', name: 'Asesorías', base: 118 },
    { key: 'espacio', name: 'Reservas de espacios', base: 342 },
    { key: 'tablet', name: 'Préstamos de tablets', base: 211 },
  ]
  const visible = services.filter((s) => filters.service === 'todos' || filters.service === s.key)
  const mod = filters.modality === 'todas' ? 1 : 0.6
  const user = filters.userType === 'todos' ? 1 : 0.5
  const status = filters.status === 'todos' ? 1 : 0.35
  const scale = (n: number) => Math.max(0, Math.round(f(n) * mod * user * status))

  const byService = visible.map((s) => ({ name: s.name, value: scale(s.base) }))
  const total = byService.reduce((a, b) => a + b.value, 0)
  const get = (name: string) => byService.find((s) => s.name === name)?.value ?? 0

  const months = ['Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago']
  const weights = [0.12, 0.15, 0.2, 0.17, 0.16, 0.2]
  const monthly = months.map((label, i) => ({
    label,
    solicitudes: Math.round(total * weights[i]),
    reservas: Math.round(get('Reservas de espacios') * weights[i]),
    capacitaciones: Math.round(get('Capacitaciones') * weights[i]),
    asesorias: Math.round(get('Asesorías') * weights[i]),
  }))

  return {
    indicators: [
      { key: 'solicitudes', label: 'Solicitudes', value: total, delta: 12 },
      { key: 'reservas', label: 'Reservas de espacios', value: get('Reservas de espacios'), delta: 8 },
      { key: 'capacitaciones', label: 'Capacitaciones', value: get('Capacitaciones'), delta: 5 },
      { key: 'asesorias', label: 'Asesorías', value: get('Asesorías'), delta: 15 },
      { key: 'espacios', label: 'Utilización de espacios (%)', value: Math.min(100, 58 + Math.round(periodFactor * 10)), delta: 4 },
      { key: 'tablets', label: 'Utilización de tablets (%)', value: Math.min(100, 41 + Math.round(periodFactor * 12)), delta: -2 },
    ],
    monthly,
    byService,
    spaceUsage: [
      { name: 'Sala de estudio', value: 72 },
      { name: 'Sala de reuniones', value: 64 },
      { name: 'Sala multimedia', value: 48 },
      { name: 'Cubículos', value: 81 },
      { name: 'Laboratorio', value: 35 },
    ],
    tabletUsage: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map((label, i) => ({ label, value: [18, 24, 27, 22, 30, 9][i] })),
    rows: byService.map((s) => ({
      service: s.name,
      total: s.value,
      approved: Math.round(s.value * 0.72),
      rejected: Math.round(s.value * 0.09),
      pending: s.value - Math.round(s.value * 0.72) - Math.round(s.value * 0.09),
    })),
  }
}
