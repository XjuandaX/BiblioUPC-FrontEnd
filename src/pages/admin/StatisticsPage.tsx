import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { StatsExport, StatsFilters, StatsPoint, StatsReport } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardHeading, DashboardCard } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { DataTable } from '@/components/ui/DataTable'
import { Input, Select } from '@/components/ui/FormField'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { EvolutionChart } from '@/components/domain/EvolutionChart'
import { faculties } from '@/config/academics'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { fmtShort } from '@/utils/dates'
import { defaultStatsFilters, monthLabel, periodRange, type StatsPeriod } from '@/utils/stats'

const BRAND = '#107b42'
const programs = [...new Set(Object.values(faculties).flat())].sort((a, b) => a.localeCompare(b, 'es'))
const STATUSES: [string, string][] = [
  ['PENDING', 'Pendiente'],
  ['APPROVED', 'Aprobada'],
  ['RESCHEDULE_PROPOSED', 'Nueva fecha propuesta'],
  ['IN_PROGRESS', 'En curso'],
  ['OVERDUE', 'Vencida'],
  ['COMPLETED', 'Finalizada'],
  ['REJECTED', 'Rechazada'],
  ['CANCELLED', 'Cancelada'],
]
/** Tarjetas por servicio: la etiqueta es la que devuelve el backend en `by_service`. */
const SERVICE_TILES = [
  { label: 'Capacitación', title: 'Capacitaciones', icon: 'graduation-cap', tone: 'violet' },
  { label: 'Asesoría', title: 'Asesorías', icon: 'headset', tone: 'cyan' },
  { label: 'Reserva de espacio', title: 'Reservas de espacios', icon: 'door-open', tone: 'lime' },
  { label: 'Préstamo de tablet', title: 'Préstamos de tablets', icon: 'tablet', tone: 'orange' },
] as const

function save(file: StatsExport) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file.blob)
  a.download = file.filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

/** RF26 / HU-26: indicadores, gráficos y filtros sobre el registro estadístico (HU-25), con exportación a Excel y CSV. */
export default function StatisticsPage() {
  const [period, setPeriod] = useState<StatsPeriod>('6m')
  const [filters, setFilters] = useState<StatsFilters>(() => defaultStatsFilters('6m'))
  const query = useQuery({ queryKey: qk.stats(filters), queryFn: () => services.statistics.getReport(filters) })
  const set = <K extends keyof StatsFilters>(k: K, v: StatsFilters[K]) => setFilters((f) => ({ ...f, [k]: v }))
  const exporter = useAction((format: 'xlsx' | 'csv') => services.statistics.exportReport(filters, format), { success: (f) => `Archivo ${f.filename} descargado.`, onSuccess: save })

  const changePeriod = (p: StatsPeriod) => {
    setPeriod(p)
    if (p !== 'custom') setFilters((f) => ({ ...f, ...periodRange(p) }))
  }
  const hasData = !!query.data?.total

  return (
    <>
      <PageHeader
        title="Estadísticas y reportes"
        description="Uso de los servicios de la Biblioteca según la fecha del servicio. Los datos se registran automáticamente con cada solicitud."
        actions={
          <>
            <Button variant="soft" icon="download" disabled={!hasData || exporter.isPending} loading={exporter.isPending && exporter.variables === 'xlsx'} onClick={() => exporter.mutate('xlsx')}>Excel</Button>
            <Button variant="soft" icon="download" disabled={!hasData || exporter.isPending} loading={exporter.isPending && exporter.variables === 'csv'} onClick={() => exporter.mutate('csv')}>CSV</Button>
            <Button variant="ghost" icon="file-text" onClick={() => window.print()}>Imprimir</Button>
          </>
        }
      />

      <Card className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <Filter label="Periodo">
          <Select value={period} onChange={(e) => changePeriod(e.target.value as StatsPeriod)}>
            <option value="30d">Últimos 30 días</option>
            <option value="90d">Últimos 90 días</option>
            <option value="6m">Últimos 6 meses</option>
            <option value="12m">Últimos 12 meses</option>
            <option value="custom">Personalizado…</option>
          </Select>
        </Filter>
        <Filter label="Servicio">
          <Select value={filters.service} onChange={(e) => set('service', e.target.value as StatsFilters['service'])}>
            <option value="todos">Todos</option>
            <option value="capacitacion">Capacitaciones</option>
            <option value="asesoria">Asesorías</option>
            <option value="espacio">Espacios</option>
            <option value="tablet">Tablets</option>
          </Select>
        </Filter>
        <Filter label="Tipo de usuario">
          <Select value={filters.userType} onChange={(e) => set('userType', e.target.value as StatsFilters['userType'])}>
            {['todos', 'Estudiante', 'Docente', 'Administrativo'].map((v) => <option key={v} value={v}>{v === 'todos' ? 'Todos' : v}</option>)}
          </Select>
        </Filter>
        <Filter label="Modalidad">
          <Select value={filters.modality} onChange={(e) => set('modality', e.target.value as StatsFilters['modality'])}>
            {['todas', 'Presencial', 'Virtual', 'Híbrida'].map((v) => <option key={v} value={v}>{v === 'todas' ? 'Todas' : v}</option>)}
          </Select>
        </Filter>
        <Filter label="Estado">
          <Select value={filters.status} onChange={(e) => set('status', e.target.value)}>
            <option value="todos">Todos</option>
            {STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
        </Filter>
        <Filter label="Programa">
          <Select value={filters.program} onChange={(e) => set('program', e.target.value)}>
            <option value="">Todos</option>
            {programs.map((p) => <option key={p}>{p}</option>)}
          </Select>
        </Filter>
        {period === 'custom' && (
          <>
            <Filter label="Desde"><Input type="date" value={filters.from} max={filters.to} onChange={(e) => e.target.value && set('from', e.target.value)} /></Filter>
            <Filter label="Hasta"><Input type="date" value={filters.to} min={filters.from} onChange={(e) => e.target.value && set('to', e.target.value)} /></Filter>
          </>
        )}
      </Card>

      <QueryBoundary query={query}>
        {(r) =>
          r.total === 0 ? (
            <EmptyState icon="bar-chart" title="Sin datos" description={`${r.message ?? 'No hay resultados para los filtros seleccionados.'} Periodo: ${fmtShort(r.from)} – ${fmtShort(r.to)}.`} />
          ) : (
            <Report r={r} showServices={filters.service === 'todos'} />
          )
        }
      </QueryBoundary>
    </>
  )
}

function Filter({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label>
      <span className="mb-1 block text-xs font-bold uppercase text-ink-soft">{label}</span>
      {children}
    </label>
  )
}

function Report({ r, showServices }: { r: StatsReport; showServices: boolean }) {
  const count = (label: string) => r.byService.find((p) => p.label === label)?.value ?? 0
  const finished = r.byStatus.find((p) => p.label === 'Finalizada')?.value ?? 0
  const rows = useMemo(
    () =>
      (
        [
          ['Servicio', r.byService],
          ['Mes', r.byMonth.map((p) => ({ ...p, label: monthLabel(p.label) }))],
          ['Estado', r.byStatus],
          ['Tipo de usuario', r.byUserType],
          ['Modalidad', r.byModality],
          ['Programa', r.byProgram],
        ] as [string, StatsPoint[]][]
      ).flatMap(([dimension, series]) => series.map((p) => ({ key: `${dimension}|${p.label}`, dimension, ...p }))),
    [r],
  )

  return (
    <div className="space-y-6">
      <p className="text-sm text-ink-soft">Periodo: <strong className="text-ink">{fmtShort(r.from)} – {fmtShort(r.to)}</strong></p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <DashboardCard label="Total de usos" value={r.total} icon="clipboard-list" tone="brand" hint={`${finished} finalizados (${Math.round((finished / r.total) * 100)} %)`} />
        {showServices && SERVICE_TILES.map((t) => <DashboardCard key={t.label} label={t.title} value={count(t.label)} icon={t.icon} tone={t.tone} hint={`${Math.round((count(t.label) / r.total) * 100)} % del total`} />)}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="lg:col-span-2">
          <CardHeading title="Usos por mes" subtitle="Según la fecha del servicio" />
          <EvolutionChart byMonth={r.byMonth} />
        </Card>
        {showServices && <SeriesCard title="Por servicio" data={r.byService} />}
        <SeriesCard title="Por estado" data={r.byStatus} />
        <SeriesCard title="Por tipo de usuario" data={r.byUserType} />
        <SeriesCard title="Por modalidad" data={r.byModality} />
        <SeriesCard title="Por programa" subtitle="Los 10 con más usos" data={r.byProgram.slice(0, 10)} className={showServices ? 'lg:col-span-2' : undefined} />
      </div>

      <Card padded={false} className="p-2 sm:p-4">
        <h2 className="px-2 pb-2 pt-2 text-lg font-bold">Tabla de datos</h2>
        <DataTable
          caption="Usos por dimensión"
          rows={rows}
          rowKey={(x) => x.key}
          columns={[
            { header: 'Dimensión', cell: (x) => <span className="text-ink-soft">{x.dimension}</span> },
            { header: 'Categoría', cell: (x) => <span className="font-semibold">{x.label}</span> },
            { header: 'Usos', cell: (x) => x.value },
            { header: '% del total', cell: (x) => `${((x.value / r.total) * 100).toFixed(1)} %` },
          ]}
        />
      </Card>
    </div>
  )
}

/** Barras horizontales de una sola serie (un solo tono; el título nombra la serie). */
function SeriesCard({ title, subtitle, data, className }: { title: string; subtitle?: string; data: StatsPoint[]; className?: string }) {
  const height = Math.max(140, data.length * 40 + 30)
  return (
    <Card className={className}>
      <CardHeading title={title} subtitle={subtitle} />
      <div style={{ height }} role="img" aria-label={`Gráfico de barras ${title.toLowerCase()}: ${data.map((d) => `${d.label}: ${d.value}`).join(', ')}`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }} barCategoryGap={8}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e1e7e1" horizontal={false} />
            <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#5b6375' }} tickLine={false} axisLine={false} />
            <YAxis type="category" dataKey="label" width={150} tick={{ fontSize: 12, fill: '#131b2e' }} tickLine={false} axisLine={{ stroke: '#e1e7e1' }} />
            <Tooltip formatter={(v) => [v, 'Usos']} cursor={{ fill: 'rgba(16,123,66,0.06)' }} />
            <Bar isAnimationActive={false} dataKey="value" name="Usos" fill={BRAND} radius={[0, 4, 4, 0]} maxBarSize={24} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}
