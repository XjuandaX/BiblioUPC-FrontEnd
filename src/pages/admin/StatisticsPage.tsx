import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { StatsFilters, StatsReport } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardHeading, DashboardCard } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { DataTable } from '@/components/ui/DataTable'
import { Select } from '@/components/ui/FormField'
import { QueryBoundary } from '@/components/ui/States'
import { useToast } from '@/components/ui/Toast'
import { qk, useQuery } from '@/hooks/useData'
import { services } from '@/services'

const COLORS = { brand: '#0a7440', violet: '#4f46e5', cyan: '#0891b2', orange: '#ea580c' }
const toneByKey = { solicitudes: 'brand', reservas: 'lime', capacitaciones: 'violet', asesorias: 'cyan', espacios: 'lime', tablets: 'orange' } as const
const iconByKey: Record<string, string> = { solicitudes: 'clipboard-list', reservas: 'door-open', capacitaciones: 'graduation-cap', asesorias: 'headset', espacios: 'building', tablets: 'tablet' }

const defaults: StatsFilters = { period: 'semestre', service: 'todos', userType: 'todos', modality: 'todas', status: 'todos' }

function exportCsv(report: StatsReport) {
  const lines = [['Servicio', 'Total', 'Aprobadas', 'Rechazadas', 'Pendientes'], ...report.rows.map((r) => [r.service, r.total, r.approved, r.rejected, r.pending])]
  const blob = new Blob(['﻿' + lines.map((l) => l.join(';')).join('\n')], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'estadisticas-crai-demo.csv'
  a.click()
  URL.revokeObjectURL(a.href)
}

/** RF26: indicadores, gráficos, filtros, tabla y exportación. Los datos son MOCK. */
export default function StatisticsPage() {
  const [filters, setFilters] = useState<StatsFilters>(defaults)
  const toast = useToast()
  const query = useQuery({ queryKey: qk.stats(filters), queryFn: () => services.statistics.getReport(filters) })
  const set = <K extends keyof StatsFilters>(k: K, v: StatsFilters[K]) => setFilters((f) => ({ ...f, [k]: v }))

  return (
    <>
      <PageHeader
        title="Estadísticas y reportes"
        description="Indicadores de uso de los servicios del CRAI."
        actions={
          <>
            <Button variant="soft" icon="download" disabled={!query.data} onClick={() => { exportCsv(query.data!); toast('Archivo CSV generado.') }}>Exportar CSV</Button>
            <Button variant="soft" icon="file-text" onClick={() => window.print()}>Imprimir / PDF</Button>
          </>
        }
      />
      <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900"><strong>Datos de demostración.</strong> Las cifras son ficticias hasta conectar el backend; la estructura (StatsReport) ya está lista para recibir datos reales.</p>

      <Card className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <label><span className="mb-1 block text-xs font-bold uppercase text-ink-soft">Periodo</span><Select value={filters.period} onChange={(e) => set('period', e.target.value as StatsFilters['period'])}><option value="30d">Últimos 30 días</option><option value="90d">Últimos 90 días</option><option value="semestre">Semestre actual</option></Select></label>
        <label><span className="mb-1 block text-xs font-bold uppercase text-ink-soft">Servicio</span><Select value={filters.service} onChange={(e) => set('service', e.target.value as StatsFilters['service'])}><option value="todos">Todos</option><option value="capacitacion">Capacitaciones</option><option value="asesoria">Asesorías</option><option value="espacio">Espacios</option><option value="tablet">Tablets</option></Select></label>
        <label><span className="mb-1 block text-xs font-bold uppercase text-ink-soft">Tipo de usuario</span><Select value={filters.userType} onChange={(e) => set('userType', e.target.value as StatsFilters['userType'])}>{['todos', 'Pregrado', 'Posgrado', 'Docente', 'Administrativo'].map((v) => <option key={v} value={v}>{v === 'todos' ? 'Todos' : v}</option>)}</Select></label>
        <label><span className="mb-1 block text-xs font-bold uppercase text-ink-soft">Modalidad</span><Select value={filters.modality} onChange={(e) => set('modality', e.target.value as StatsFilters['modality'])}>{['todas', 'Presencial', 'Virtual', 'Híbrida'].map((v) => <option key={v} value={v}>{v === 'todas' ? 'Todas' : v}</option>)}</Select></label>
        <label><span className="mb-1 block text-xs font-bold uppercase text-ink-soft">Estado</span><Select value={filters.status} onChange={(e) => set('status', e.target.value as StatsFilters['status'])}>{['todos', 'Pendiente', 'Aprobada', 'Rechazada', 'Completada', 'Cancelada'].map((v) => <option key={v} value={v}>{v === 'todos' ? 'Todos' : v}</option>)}</Select></label>
      </Card>

      <QueryBoundary query={query}>
        {(r) => (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {r.indicators.map((i) => <DashboardCard key={i.key} label={i.label} value={i.value} delta={i.delta} icon={iconByKey[i.key]} tone={toneByKey[i.key as keyof typeof toneByKey]} />)}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeading title="Evolución mensual" subtitle="Solicitudes por servicio" />
                <div className="h-72" role="img" aria-label="Gráfico de líneas: evolución mensual de solicitudes, reservas, capacitaciones y asesorías">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={r.monthly}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e3e7ef" />
                      <XAxis dataKey="label" tick={{ fontSize: 12 }} /><YAxis tick={{ fontSize: 12 }} allowDecimals={false} /><Tooltip /><Legend />
                      <Line isAnimationActive={false} type="monotone" dataKey="solicitudes" stroke={COLORS.brand} strokeWidth={2.5} dot={false} name="Total" />
                      <Line isAnimationActive={false} type="monotone" dataKey="reservas" stroke={COLORS.orange} strokeWidth={2} dot={false} name="Reservas" />
                      <Line isAnimationActive={false} type="monotone" dataKey="capacitaciones" stroke={COLORS.violet} strokeWidth={2} dot={false} name="Capacitaciones" />
                      <Line isAnimationActive={false} type="monotone" dataKey="asesorias" stroke={COLORS.cyan} strokeWidth={2} dot={false} name="Asesorías" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </Card>
              <Card>
                <CardHeading title="Utilización de espacios" subtitle="% de franjas ocupadas por tipo de espacio" />
                <div className="h-72" role="img" aria-label="Gráfico de barras: porcentaje de utilización por espacio">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={r.spaceUsage} layout="vertical" margin={{ left: 24 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e3e7ef" horizontal={false} />
                      <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12 }} unit="%" /><YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 12 }} /><Tooltip formatter={(v) => `${v}%`} />
                      <Bar isAnimationActive={false} dataKey="value" fill={COLORS.brand} radius={[0, 6, 6, 0]} name="Utilización" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
              <Card className="lg:col-span-2">
                <CardHeading title="Uso de tablets por día" subtitle="Préstamos durante la semana" />
                <div className="h-56" role="img" aria-label="Gráfico de barras: préstamos de tablets por día de la semana">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={r.tabletUsage}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e3e7ef" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 12 }} /><YAxis tick={{ fontSize: 12 }} allowDecimals={false} /><Tooltip />
                      <Bar isAnimationActive={false} dataKey="value" fill={COLORS.orange} radius={[6, 6, 0, 0]} name="Préstamos" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </div>

            <Card padded={false} className="p-2 sm:p-4">
              <h2 className="px-2 pb-2 pt-2 text-lg font-bold">Detalle por servicio</h2>
              <DataTable
                caption="Detalle por servicio"
                rows={r.rows}
                rowKey={(x) => x.service}
                columns={[
                  { header: 'Servicio', cell: (x) => <span className="font-semibold">{x.service}</span> },
                  { header: 'Total', cell: (x) => x.total },
                  { header: 'Aprobadas', cell: (x) => x.approved },
                  { header: 'Rechazadas', cell: (x) => x.rejected },
                  { header: 'Pendientes', cell: (x) => x.pending },
                ]}
              />
            </Card>
          </div>
        )}
      </QueryBoundary>
    </>
  )
}
