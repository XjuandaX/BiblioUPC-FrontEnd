import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { StatsPoint } from '@/types'
import { monthLabel } from '@/utils/stats'

const BRAND = '#0a7440'

/** Solicitudes por mes (una sola serie: el título de la tarjeta la nombra, sin leyenda). */
export function EvolutionChart({ byMonth, height = 'h-72' }: { byMonth: StatsPoint[]; height?: string }) {
  const data = byMonth.map((p) => ({ label: monthLabel(p.label), value: p.value }))
  if (!data.length) return <p className={`${height} grid place-items-center text-sm text-ink-soft`}>Sin solicitudes en el periodo.</p>
  return (
    <div className={height} role="img" aria-label={`Gráfico de líneas: solicitudes por mes. ${data.map((d) => `${d.label}: ${d.value}`).join(', ')}`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e3e7ef" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#5b6478' }} tickLine={false} axisLine={{ stroke: '#e3e7ef' }} />
          <YAxis tick={{ fontSize: 12, fill: '#5b6478' }} allowDecimals={false} tickLine={false} axisLine={false} />
          <Tooltip formatter={(v) => [v, 'Solicitudes']} cursor={{ stroke: '#94a3b8', strokeDasharray: '3 3' }} />
          <Line isAnimationActive={false} type="monotone" dataKey="value" name="Solicitudes" stroke={BRAND} strokeWidth={2} dot={{ r: 4, fill: BRAND, stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 6 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
