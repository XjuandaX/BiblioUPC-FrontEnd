import { useMemo, useState } from 'react'
import { useQueries } from '@tanstack/react-query'
import type { StatsExport, StatsFilters, StatsPoint, StatsReport } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardHeading, DashboardCard } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { DataTable } from '@/components/ui/DataTable'
import { Input, Select } from '@/components/ui/FormField'
import { EmptyState, LoadingState, QueryBoundary } from '@/components/ui/States'
import { EvolutionChart } from '@/components/domain/EvolutionChart'
import { UpecitoFacts } from '@/components/upecito/UpecitoFacts'
import { FacultyHeatmap, SERVICES, SeriesCard, ServiceDonut, SmallDonut, StackedMonthly, type ServiceLabel } from '@/components/domain/StatsCharts'
import { faculties, facultyOf } from '@/config/academics'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { fmtShort } from '@/utils/dates'
import { defaultStatsFilters, monthLabel, periodRange, semesterLabel, type StatsPeriod } from '@/utils/stats'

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
/** Filtro de servicio del portal para cada etiqueta de `by_service` del backend. */
const SERVICE_KEY: Record<ServiceLabel, StatsFilters['service']> = { Capacitación: 'capacitacion', 'Reserva de espacio': 'espacio', Asesoría: 'asesoria', 'Préstamo de tablet': 'tablet' }
/** Paleta validada para donas pequeñas (tipo de usuario, modalidad); el gris es siempre "No informado". */
const PARTS = ['#107b42', '#e0a419', '#4a6fd8']
const partColors = (data: StatsPoint[]) => {
  let i = 0
  return data.map((d) => (/no informad/i.test(d.label) ? '#a7b0a7' : PARTS[i++] ?? '#a7b0a7'))
}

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
  // Cruces servicio × mes y servicio × facultad: si el backend ya los entrega en el resumen se usan tal cual;
  // si no, se pide el mismo resumen filtrado por cada servicio (1 + 4 peticiones) y la facultad sale del programa.
  const all = filters.service === 'todos'
  const r0 = query.data
  const serverCross = !!(r0?.byServiceMonth && r0?.byServiceDepartment)
  const perService = useQueries({
    queries: SERVICES.map((sv) => {
      const f = { ...filters, service: SERVICE_KEY[sv.label] }
      return { queryKey: qk.stats(f), queryFn: () => services.statistics.getReport(f), enabled: all && !!r0?.total && !serverCross }
    }),
  })
  const cross: Cross | undefined = !all || !r0
    ? undefined
    : serverCross
      ? {
          months: Object.fromEntries(SERVICES.map((s) => [s.label, r0.byServiceMonth![s.label] ?? []])) as Record<ServiceLabel, StatsPoint[]>,
          faculties: Object.fromEntries(SERVICES.map((s) => [s.label, toFacultyMap(r0.byServiceDepartment![s.label] ?? [])])) as Record<ServiceLabel, Map<string, number>>,
        }
      : perService.every((q) => q.data)
        ? {
            months: Object.fromEntries(SERVICES.map((s, i) => [s.label, perService[i].data!.byMonth])) as Record<ServiceLabel, StatsPoint[]>,
            faculties: Object.fromEntries(SERVICES.map((s, i) => [s.label, facultiesOf(perService[i].data!)])) as Record<ServiceLabel, Map<string, number>>,
          }
        : undefined
  const set = <K extends keyof StatsFilters>(k: K, v: StatsFilters[K]) => setFilters((f) => ({ ...f, [k]: v }))
  const exporter = useAction((format: 'xlsx' | 'csv' | 'pdf') => services.statistics.exportReport(filters, format), { success: (f) => `Archivo ${f.filename} descargado.`, onSuccess: save })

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
            <Button variant="soft" icon="download" disabled={!hasData || exporter.isPending} loading={exporter.isPending && exporter.variables === 'pdf'} onClick={() => exporter.mutate('pdf')}>PDF</Button>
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
            <Report r={r} showServices={all} cross={cross} loadingCross={all && !serverCross && perService.some((q) => q.isLoading)} />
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

/** Cruces por servicio listos para graficar. */
interface Cross {
  months: Record<ServiceLabel, StatsPoint[]>
  faculties: Record<ServiceLabel, Map<string, number>>
}

/** Usos por facultad cuando el backend solo agrupa por programa: cada programa se suma en su facultad. */
function byFaculty(programs: StatsPoint[]) {
  const out = new Map<string, number>()
  for (const p of programs) {
    const f = facultyOf(p.label) || (/no informad/i.test(p.label) ? 'No informada' : 'Otra')
    out.set(f, (out.get(f) ?? 0) + p.value)
  }
  return out
}

/** Usos por facultad que ya vienen agrupados por el backend (`by_department`). */
function toFacultyMap(departments: StatsPoint[]) {
  const out = new Map<string, number>()
  for (const d of departments) {
    const f = !d.label || /no informad/i.test(d.label) ? 'No informada' : d.label
    out.set(f, (out.get(f) ?? 0) + d.value)
  }
  return out
}

/** Facultades de un resumen: `by_department` si el backend lo entrega; si no, se deducen del programa. */
const facultiesOf = (r: StatsReport) => (r.byDepartment ? toFacultyMap(r.byDepartment) : byFaculty(r.byProgram))

function Report({ r, showServices, cross, loadingCross }: { r: StatsReport; showServices: boolean; cross?: Cross; loadingCross: boolean }) {
  const count = (label: string) => r.byService.find((p) => p.label === label)?.value ?? 0
  const value = (series: StatsPoint[], re: RegExp) => series.filter((p) => re.test(p.label)).reduce((a, p) => a + p.value, 0)
  const finished = value(r.byStatus, /finalizad/i)
  const dropped = value(r.byStatus, /cancelad|rechazad/i)
  const students = value(r.byUserType, /estudiante/i)
  const months = Math.max(1, r.byMonth.length)
  const peak = [...r.byMonth].sort((a, b) => b.value - a.value)[0]
  const topService = SERVICES.map((s) => ({ ...s, v: count(s.label) })).sort((a, b) => b.v - a.v)[0]
  const facultyTotals = useMemo(() => facultiesOf(r), [r])
  const faculties = useMemo(() => [...facultyTotals].filter(([f]) => f !== 'No informada' && f !== 'Otra').sort((a, b) => b[1] - a[1]), [facultyTotals])
  const share = (v: number) => `${Math.round((v / r.total) * 100)} %`

  // Facultad × servicio (con el desglose por servicio) o solo por facultad (si ya hay un servicio filtrado).
  const heat = useMemo(() => {
    if (!cross) return [...facultyTotals].map(([faculty, total]) => ({ faculty, total, values: {} as Partial<Record<ServiceLabel, number>> }))
    const per = SERVICES.map((s) => [s.label, cross.faculties[s.label]] as const)
    const names = [...new Set(per.flatMap(([, m]) => [...m.keys()]))]
    return names
      .map((faculty) => {
        const values = Object.fromEntries(per.map(([label, m]) => [label, m.get(faculty) ?? 0])) as Partial<Record<ServiceLabel, number>>
        return { faculty, values, total: Object.values(values).reduce((a, b) => a + (b ?? 0), 0) }
      })
      .sort((a, b) => Number(a.faculty === 'No informada') - Number(b.faculty === 'No informada') || b.total - a.total)
  }, [cross, facultyTotals])

  const rows = useMemo(
    () =>
      (
        [
          ['Servicio', r.byService],
          ['Mes', r.byMonth.map((p) => ({ ...p, label: monthLabel(p.label) }))],
          ['Semestre', (r.bySemester ?? []).map((p) => ({ ...p, label: semesterLabel(p.label) }))],
          ['Estado', r.byStatus],
          ['Tipo de usuario', r.byUserType],
          ['Modalidad', r.byModality],
          ['Facultad', [...facultyTotals].map(([label, v]) => ({ label, value: v }))],
          ['Programa', r.byProgram],
        ] as [string, StatsPoint[]][]
      ).flatMap(([dimension, series]) => series.map((p) => ({ key: `${dimension}|${p.label}`, dimension, ...p }))),
    [r, facultyTotals],
  )

  return (
    <div className="space-y-6">
      <p className="text-sm text-ink-soft">Periodo: <strong className="text-ink">{fmtShort(r.from)} – {fmtShort(r.to)}</strong> · {months} mes(es) con datos</p>

      {/* Indicadores principales */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardCard label="Total de usos" value={r.total.toLocaleString('es-CO')} icon="clipboard-list" tone="brand" hint={`${finished} finalizados (${share(finished)})`} />
        <DashboardCard label="Promedio mensual" value={Math.round(r.total / months).toLocaleString('es-CO')} icon="trending-up" tone="cyan" hint={peak ? `Mes pico: ${monthLabel(peak.label)} (${peak.value})` : undefined} />
        <DashboardCard label={showServices ? 'Servicio más usado' : 'Uso por estudiantes'} value={showServices ? topService.title : share(students)} icon={showServices ? 'award' : 'graduation-cap'} tone="violet" hint={showServices ? `${topService.v} usos · ${share(topService.v)} del total` : `${students} usos de estudiantes`} />
        <DashboardCard label="Facultad con más usos" value={faculties[0] ? faculties[0][0].replace(/^Facultad de /, '') : '—'} icon="building" tone="lime" hint={faculties[0] ? `${faculties[0][1]} usos · ${share(faculties[0][1])}` : 'Sin programas informados'} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <MiniStat label="Tasa de finalización" value={share(finished)} detail="Solicitudes que llegaron a «Finalizada»" />
        <MiniStat label="Cancelaciones y rechazos" value={share(dropped)} detail={`${dropped} solicitudes no se prestaron`} />
        {r.uniqueUsers ? (
          <MiniStat label="Usuarios únicos" value={r.uniqueUsers.toLocaleString('es-CO')} detail={`${(r.total / r.uniqueUsers).toLocaleString('es-CO', { maximumFractionDigits: 1 })} usos por persona en promedio`} />
        ) : (
          <MiniStat label="Uso por estudiantes" value={share(students)} detail="Del total de usos con tipo de usuario" />
        )}
      </div>
      <UpecitoFacts report={r} showServices={showServices} />

      {/* Servicios: participación y evolución */}
      {showServices ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <ServiceDonut data={r.byService} total={r.total} />
          <Card>
            <CardHeading icon="bar-chart" title="Usos por mes y servicio" subtitle="Según la fecha del servicio" />
            {cross ? <StackedMonthly byService={cross.months} /> : loadingCross ? <LoadingState label="Cruzando servicios…" /> : <EvolutionChart byMonth={r.byMonth} />}
          </Card>
        </div>
      ) : (
        <Card>
          <CardHeading title="Usos por mes" subtitle="Según la fecha del servicio" />
          <EvolutionChart byMonth={r.byMonth} />
        </Card>
      )}

      {/* Semestres: AAAA-1 (enero a junio) y AAAA-2 (julio a diciembre) */}
      {!!r.bySemester?.length && (
        <SeriesCard title="Usos por semestre" subtitle="Semestre 1: enero a junio · semestre 2: julio a diciembre" data={r.bySemester.map((p) => ({ ...p, label: semesterLabel(p.label) }))} total={r.total} />
      )}

      {/* Facultades */}
      <Card>
        <CardHeading icon="building" title={showServices ? '¿Qué facultad usa más cada servicio?' : 'Usos por facultad'} subtitle={`${r.byDepartment ? 'Según la facultad registrada del solicitante.' : 'La facultad se deduce del programa del solicitante.'} Pasa el cursor por una celda para ver su peso en la facultad.`} />
        {showServices && !cross && loadingCross ? <LoadingState label="Cruzando servicios…" /> : showServices && cross ? <FacultyHeatmap rows={heat} /> : (
          <SeriesCard title="Facultades" data={heat.map((h) => ({ label: h.faculty.replace(/^Facultad de /, ''), value: h.total }))} total={r.total} className="border-0 !p-0 shadow-none" />
        )}
      </Card>

      {/* Quién y cómo */}
      <div className="grid gap-6 lg:grid-cols-3">
        <SmallDonut title="Por tipo de usuario" data={r.byUserType} colors={partColors(r.byUserType)} />
        <SmallDonut title="Por modalidad" subtitle="Capacitaciones y asesorías" data={r.byModality} colors={partColors(r.byModality)} />
        <SeriesCard title="Por estado" data={r.byStatus} total={r.total} />
      </div>
      <SeriesCard title="Programas con más usos" subtitle="Los 10 primeros" data={r.byProgram.filter((p) => !/no informad/i.test(p.label)).slice(0, 10)} total={r.total} />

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

/** Indicador secundario: número grande y una línea que lo explica. */
function MiniStat({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="rounded-2xl border border-line/70 bg-white px-5 py-4">
      <p className="text-xs font-bold uppercase tracking-wide text-ink-soft">{label}</p>
      <p className="mt-1 text-2xl font-extrabold tabular-nums">{value}</p>
      <p className="text-xs text-ink-soft">{detail}</p>
    </div>
  )
}
