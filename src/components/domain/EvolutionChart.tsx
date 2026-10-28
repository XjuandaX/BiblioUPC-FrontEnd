import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { StatsReport } from '@/types'

const COLORS = { brand: '#0a7440', violet: '#4f46e5', cyan: '#0891b2', orange: '#ea580c' }

/** Evolución mensual de solicitudes por servicio (misma gráfica que en Estadísticas). */
export function EvolutionChart({ monthly, height = 'h-72' }: { monthly: StatsReport['monthly']; height?: string }) {
  return (
    <div className={height} role="img" aria-label="Gráfico de líneas: evolución mensual de solicitudes, reservas, capacitaciones y asesorías">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={monthly}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e3e7ef" />
          <XAxis dataKey="label" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
          <Tooltip />
          <Legend />
          <Line isAnimationActive={false} type="monotone" dataKey="solicitudes" stroke={COLORS.brand} strokeWidth={2.5} dot={false} name="Total" />
          <Line isAnimationActive={false} type="monotone" dataKey="reservas" stroke={COLORS.orange} strokeWidth={2} dot={false} name="Reservas" />
          <Line isAnimationActive={false} type="monotone" dataKey="capacitaciones" stroke={COLORS.violet} strokeWidth={2} dot={false} name="Capacitaciones" />
          <Line isAnimationActive={false} type="monotone" dataKey="asesorias" stroke={COLORS.cyan} strokeWidth={2} dot={false} name="Asesorías" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
