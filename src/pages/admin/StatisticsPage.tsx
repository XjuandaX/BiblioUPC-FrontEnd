import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useQueries } from '@tanstack/react-query'
import { differenceInCalendarDays, parseISO } from 'date-fns'
import type { StatsExport, StatsFilters, StatsPoint, StatsReport } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardHeading, DashboardCard } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { FormField, Input, Select } from '@/components/ui/FormField'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { EmptyState, LoadingState, QueryBoundary } from '@/components/ui/States'
import { EvolutionChart } from '@/components/domain/EvolutionChart'
import { UpecitoFacts } from '@/components/upecito/UpecitoFacts'
import { FacultyHeatmap, SERVICES, SeriesCard, ServiceDonut, SmallDonut, StackedMonthly, type ServiceLabel } from '@/components/domain/StatsCharts'
import { faculties, facultyNames, facultyOf } from '@/config/academics'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { addDaysISO, fmtShort, today } from '@/utils/dates'
import { cn } from '@/utils/misc'
import { defaultStatsFilters, monthLabel, periodRange, semesterLabel, STATS_MAX_RANGE_DAYS, STATS_PERIODS, type StatsPeriod } from '@/utils/stats'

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
const PARTS = ['#3c7f1e', '#e0a419', '#4a6fd8']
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

function PowerBIExport() {
  const [open, setOpen] = useState(false)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const invalid = !!from && !!to && to < from
  const download = useAction(() => services.statistics.exportPowerBI({ from, to }), {
    onSuccess: (file) => { save(file); setOpen(false) },
    onError: () => true,
  })

  return (
    <>
      <Button variant="soft" icon="download" onClick={() => { download.reset(); setOpen(true) }}>Exportar a Power BI</Button>
      <Modal open={open} title="Exportar a Power BI" description="Descarga los 12 CSV en un ZIP. El rango incluye ambas fechas de solicitud, en hora de Bogotá."
        onClose={() => { if (!download.isPending) setOpen(false) }}
        footer={<Button icon="download" disabled={invalid} loading={download.isPending} onClick={() => download.mutate()}>Descargar ZIP</Button>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Desde (opcional)" hint="En blanco, desde la primera solicitud.">{(p) => <Input {...p} type="date" value={from} disabled={download.isPending} onChange={(e) => setFrom(e.target.value)} />}</FormField>
          <FormField label="Hasta (opcional)" hint="En blanco, hasta hoy." error={invalid ? 'La fecha final debe ser igual o posterior a la inicial.' : undefined}>{(p) => <Input {...p} type="date" min={from || undefined} value={to} invalid={invalid} disabled={download.isPending} onChange={(e) => setTo(e.target.value)} />}</FormField>
        </div>
        {download.error && <p role="alert" className="mt-3 text-sm text-red-700">{download.error.message}</p>}
      </Modal>
    </>
  )
}

/** RF26 / HU-26: indicadores, gráficos y filtros sobre el registro estadístico (HU-25), con exportación a Excel y PDF e impresión. */
export default function StatisticsPage() {
  const [period, setPeriod] = useState<StatsPeriod>('semestre')
  const [filters, setFilters] = useState<StatsFilters>(() => defaultStatsFilters('semestre'))
  const [customOpen, setCustomOpen] = useState(false)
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
  const exporter = useAction((format: 'xlsx' | 'pdf') => services.statistics.exportReport(filters, format), { success: (f) => `Archivo ${f.filename} descargado.`, onSuccess: save })

  // «Personalizado» abre un formulario con el rango; el periodo solo cambia al aplicarlo (cancelar deja el anterior).
  const changePeriod = (p: StatsPeriod) => {
    if (p === 'custom') return setCustomOpen(true)
    setPeriod(p)
    setFilters((f) => ({ ...f, ...periodRange(p) }))
  }
  const applyCustom = (range: Pick<StatsFilters, 'from' | 'to'>) => {
    setPeriod('custom')
    setFilters((f) => ({ ...f, ...range }))
    setCustomOpen(false)
  }
  const hasData = !!query.data?.total

  return (
    <>
      <PageHeader
        title="Estadísticas y reportes"
        description="Uso de los servicios de la Biblioteca según la fecha del servicio. Los datos se registran automáticamente con cada solicitud."
        actionsEnd
        actions={
          <>
            <Button variant="soft" icon="download" disabled={!hasData || exporter.isPending} loading={exporter.isPending && exporter.variables === 'xlsx'} onClick={() => exporter.mutate('xlsx')}>Excel</Button>
            <Button variant="soft" icon="download" disabled={!hasData || exporter.isPending} loading={exporter.isPending && exporter.variables === 'pdf'} onClick={() => exporter.mutate('pdf')}>PDF</Button>
            <PowerBIExport />
            <Button variant="ghost" icon="file-text" onClick={() => window.print()}>Imprimir</Button>
          </>
        }
      />

      <Card className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Filter
          label="Periodo"
          aside={period === 'custom' && <button type="button" onClick={() => setCustomOpen(true)} className="text-xs font-semibold text-brand-700 hover:underline">Cambiar fechas</button>}
        >
          <Select value={period} onChange={(e) => changePeriod(e.target.value as StatsPeriod)}>
            {STATS_PERIODS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            <option value="custom">Personalizado</option>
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
        <Filter label="Sede">
          <Select value={filters.campus} onChange={(e) => set('campus', e.target.value as StatsFilters['campus'])}>
            <option value="">Todas</option>
            {['Valledupar', 'Aguachica', 'No informado'].map((v) => <option key={v}>{v}</option>)}
          </Select>
        </Filter>
        <Filter label="Facultad" wide>
          <Select value={filters.faculty} onChange={(e) => setFilters((f) => ({ ...f, faculty: e.target.value, program: e.target.value && f.program && !faculties[e.target.value]?.includes(f.program) ? '' : f.program }))}>
            <option value="">Todas</option>
            {facultyNames.map((f) => <option key={f} value={f}>{f.replace(/^Facultad de /, '')}</option>)}
          </Select>
        </Filter>
        <Filter label="Programa" wide>
          <Select value={filters.program} onChange={(e) => set('program', e.target.value)}>
            <option value="">Todos</option>
            {(filters.faculty ? faculties[filters.faculty] ?? [] : programs).map((p) => <option key={p}>{p}</option>)}
          </Select>
        </Filter>
      </Card>
      <CustomPeriodModal open={customOpen} from={filters.from} to={filters.to} onClose={() => setCustomOpen(false)} onApply={applyCustom} />

      <QueryBoundary query={query}>
        {(r) =>
          r.total === 0 ? (
            <EmptyState icon="bar-chart" title="Sin datos" description={`${r.message ?? 'No hay resultados para los filtros seleccionados.'} ${r.uniqueUsers !== undefined ? `Usuarios únicos: ${r.uniqueUsers}. ` : ''}Periodo: ${fmtShort(r.from)} – ${fmtShort(r.to)}.`} />
          ) : (
            <Report r={r} filters={filters} showServices={all} cross={cross} loadingCross={all && !serverCross && perService.some((q) => q.isLoading)} />
          )
        }
      </QueryBoundary>
    </>
  )
}

/** `aside`: acción pequeña junto a la etiqueta (fuera del <label> para no anidar controles). */
/** `wide`: en móvil ocupa las dos columnas (opciones largas como facultad o programa). */
function Filter({ label, aside, wide, children }: { label: string; aside?: ReactNode; wide?: boolean; children: ReactNode }) {
  return (
    <div className={cn('relative min-w-0', wide && 'col-span-2 lg:col-span-1')}>
      <label>
        <span className="mb-1 block text-xs font-bold uppercase text-ink-soft">{label}</span>
        {children}
      </label>
      {aside && <div className="absolute right-0 top-0">{aside}</div>}
    </div>
  )
}

/** Periodo personalizado: un formulario aparte con «Desde» y «Hasta» (hasta hoy y como máximo dos años, como el backend). */
function CustomPeriodModal({ open, from, to, onClose, onApply }: { open: boolean; from: string; to: string; onClose: () => void; onApply: (range: Pick<StatsFilters, 'from' | 'to'>) => void }) {
  const [draft, setDraft] = useState({ from, to })
  useEffect(() => { if (open) setDraft({ from, to }) }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const max = today()
  const error = !draft.from || !draft.to
    ? 'Elige las dos fechas.'
    : draft.from > draft.to
      ? '«Desde» no puede ser posterior a «Hasta».'
      : draft.from > max
        ? '«Desde» no puede ser una fecha futura: aún no hay usos que contar.'
        : differenceInCalendarDays(parseISO(draft.to), parseISO(draft.from)) > STATS_MAX_RANGE_DAYS
          ? 'El rango de fechas no puede superar dos años.'
          : undefined
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Periodo personalizado"
      description="Elige el rango de fechas que quieres revisar."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button icon="check" disabled={!!error} onClick={() => onApply({ from: draft.from, to: draft.to > max ? max : draft.to })}>Aplicar</Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Desde">{(p) => <Input {...p} type="date" value={draft.from} max={draft.to || max} onChange={(e) => setDraft((d) => ({ ...d, from: e.target.value }))} />}</FormField>
        <FormField label="Hasta">{(p) => <Input {...p} type="date" value={draft.to} min={draft.from} max={max} onChange={(e) => setDraft((d) => ({ ...d, to: e.target.value }))} />}</FormField>
      </div>
      {error && draft.from && draft.to && <p role="alert" className="mt-3 text-xs font-medium text-red-600">{error}</p>}
    </Modal>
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

function Report({ r, filters, showServices, cross, loadingCross }: { r: StatsReport; filters: StatsFilters; showServices: boolean; cross?: Cross; loadingCross: boolean }) {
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

  return (
    <div className="space-y-6">
      <p className="text-sm text-ink-soft">Periodo: <strong className="text-ink">{fmtShort(r.from)} – {fmtShort(r.to)}</strong> · {months} mes(es) con datos</p>

      {/* Indicadores principales */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardCard label="Total de usos" value={r.total.toLocaleString('es-CO')} icon="clipboard-list" tone="brand" hint={`${finished} finalizados (${share(finished)})`} />
        <DashboardCard label="Promedio mensual" value={Math.round(r.total / months).toLocaleString('es-CO')} icon="trending-up" tone="asesorias" hint={peak ? `Mes pico: ${monthLabel(peak.label)} (${peak.value})` : undefined} />
        <DashboardCard label={showServices ? 'Servicio más usado' : 'Uso por estudiantes'} value={showServices ? topService.title : share(students)} icon={showServices ? 'award' : 'graduation-cap'} tone="capacitaciones" hint={showServices ? `${topService.v} usos · ${share(topService.v)} del total` : `${students} usos de estudiantes`} />
        <DashboardCard label="Facultad con más usos" value={faculties[0] ? faculties[0][0].replace(/^Facultad de /, '') : '—'} icon="building" tone="espacios" hint={faculties[0] ? `${faculties[0][1]} usos · ${share(faculties[0][1])}` : 'Sin programas informados'} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <MiniStat label="Tasa de finalización" value={share(finished)} detail="Solicitudes que llegaron a «Finalizada»" />
        <MiniStat label="Cancelaciones y rechazos" value={share(dropped)} detail={`${dropped} solicitudes no se prestaron`} />
        {r.uniqueUsers !== undefined ? (
          <MiniStat label="Usuarios únicos" value={r.uniqueUsers.toLocaleString('es-CO')} detail={r.uniqueUsers === 0 ? 'Sin usuarios en el periodo' : `${(r.total / r.uniqueUsers).toLocaleString('es-CO', { maximumFractionDigits: 1 })} usos por persona en promedio`} />
        ) : (
          <MiniStat label="Uso por estudiantes" value={share(students)} detail="Del total de usos con tipo de usuario" />
        )}
      </div>
      <UpecitoFacts report={r} showServices={showServices} />

      <QualitySection r={r} />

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

      <StatsTables r={r} filters={filters} />
    </div>
  )
}

const hoursLabel = (h: number | null | undefined) =>
  h === null || h === undefined ? '—' : h < 1 ? `${Math.round(h * 60)} min` : `${h.toLocaleString('es-CO', { maximumFractionDigits: 1 })} h`

/**
 * 2.1.0: calidad y atención (calificación, asistentes, tiempo de respuesta y préstamos de tablet) y las series por sede,
 * temática y día de la semana. Cada bloque aparece solo si el backend lo trae.
 */
function QualitySection({ r }: { r: StatsReport }) {
  const response = r.responseHours?.filter((p) => p.value > 0) ?? []
  const avgResponse = response.length ? response.reduce((a, p) => a + p.value, 0) / response.length : null
  const loans = r.tabletLoans
  const stats = [
    r.averageRating !== undefined && { label: 'Calificación promedio', value: r.averageRating ? `${r.averageRating.toLocaleString('es-CO', { maximumFractionDigits: 1 })} / 5` : '—', detail: r.rated ? `${r.rated} servicios calificados` : 'Aún no hay calificaciones' },
    r.attendees !== undefined && { label: 'Asistentes registrados', value: r.attendees.toLocaleString('es-CO'), detail: 'Con el QR o registrados a mano' },
    r.responseHours && { label: 'Tiempo de respuesta', value: hoursLabel(avgResponse), detail: 'Promedio hasta la primera respuesta del personal' },
    loans && { label: 'Préstamos de tablet', value: hoursLabel(loans.averageHours), detail: loans.returned ? `Duración promedio de ${loans.returned} devueltos · ${loans.upToStandard} en ${loans.standardHours} h o menos` : 'Sin préstamos devueltos en el periodo' },
  ].filter(Boolean) as { label: string; value: string; detail: string }[]
  const series = [
    r.byCampus?.length && { title: 'Por sede', data: r.byCampus },
    r.byTopic?.length && { title: 'Por temática', subtitle: 'Tema de la asesoría o línea de la capacitación', data: r.byTopic.slice(0, 10) },
    r.byWeekday?.length && { title: 'Por día de la semana', data: r.byWeekday },
    response.length && { title: 'Tiempo de respuesta por servicio (h)', subtitle: 'Horas promedio hasta la primera respuesta', data: response },
    r.attendeesByService?.length && { title: 'Asistentes por servicio', data: r.attendeesByService },
  ].filter(Boolean) as { title: string; subtitle?: string; data: StatsPoint[] }[]
  if (!stats.length && !series.length) return null
  return (
    <section aria-labelledby="calidad" className="space-y-4">
      <h2 id="calidad" className="text-lg font-extrabold">Calidad y atención</h2>
      {stats.length > 0 && <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map((s) => <MiniStat key={s.label} {...s} />)}</div>}
      {series.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-2">
          {series.map((s) => <SeriesCard key={s.title} title={s.title} subtitle={s.subtitle} data={s.data} total={s.title.startsWith('Tiempo') ? undefined : r.total} />)}
        </div>
      )}
    </section>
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

/** Fila de una tabla de datos: `group` = encabezado de grupo con subtotal; `total` = fila de totales. */
interface TableRow {
  key: string
  cells: ReactNode[]
  kind?: 'group' | 'total'
}

/** Tabla simple: primera columna como encabezado de fila y las cifras alineadas a la derecha. */
function StatTable({ caption, headers, rows }: { caption: string; headers: string[]; rows: TableRow[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line text-xs uppercase tracking-wide text-ink-soft">
            {headers.map((h, i) => <th key={h} scope="col" className={cn('whitespace-nowrap px-4 py-3 font-semibold', i > 0 && 'text-right')}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className={cn('border-b border-line/70 last:border-0', row.kind === 'group' && 'bg-tint/60', row.kind === 'total' && 'border-t-2 border-t-line')}>
              {row.cells.map((c, i) =>
                i === 0 ? (
                  <th key={i} scope="row" className={cn('px-4 py-2.5 text-left', row.kind ? 'font-extrabold' : 'font-semibold')}>{c}</th>
                ) : (
                  <td key={i} className={cn('whitespace-nowrap px-4 py-2.5 text-right tabular-nums', row.kind && 'font-bold')}>{c}</td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Tablas de datos una a la vez, con flechas a los lados del título y desplazamiento horizontal entre ellas. */
function TablesCarousel({ slides }: { slides: { title: string; subtitle?: string; content: ReactNode }[] }) {
  const [index, setIndex] = useState(0)
  const n = slides.length
  const go = (d: number) => setIndex((i) => (i + d + n) % n)
  // El alto sigue a la tabla visible (cada una mide distinto) y también se anima.
  const refs = useRef<(HTMLDivElement | null)[]>([])
  const [height, setHeight] = useState<number>()
  useLayoutEffect(() => {
    const el = refs.current[index]
    if (!el) return
    setHeight(el.offsetHeight)
    const ro = new ResizeObserver(() => setHeight(el.offsetHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [index])
  const current = slides[index]
  const arrow = 'grid size-10 shrink-0 place-items-center rounded-full border border-line bg-white text-brand-700 transition hover:bg-tint'

  return (
    <Card padded={false} className="p-2 sm:p-4">
      <div className="flex items-center gap-3 px-2 pb-4 pt-2 print:hidden">
        <button type="button" aria-label="Tabla anterior" onClick={() => go(-1)} className={arrow}><Icon name="chevron-left" /></button>
        <div className="min-w-0 flex-1 text-center">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">Tabla {index + 1} de {n}</p>
          <h2 className="text-lg font-bold" aria-live="polite">{current.title}</h2>
          {current.subtitle && <p className="text-xs text-ink-soft">{current.subtitle}</p>}
          <div className="mt-2 flex justify-center gap-1.5">
            {slides.map((s, i) => (
              <button
                key={s.title}
                type="button"
                aria-label={`Ver ${s.title}`}
                aria-current={i === index}
                onClick={() => setIndex(i)}
                className={cn('h-1.5 rounded-full transition-all duration-300', i === index ? 'w-6 bg-brand-700' : 'w-1.5 bg-line hover:bg-ink-soft')}
              />
            ))}
          </div>
        </div>
        <button type="button" aria-label="Tabla siguiente" onClick={() => go(1)} className={arrow}><Icon name="chevron-right" /></button>
      </div>
      <div className="overflow-hidden transition-[height] duration-500 ease-out motion-reduce:transition-none print:!h-auto" style={{ height }}>
        <div className="flex items-start transition-transform duration-500 ease-out motion-reduce:transition-none print:block print:!transform-none" style={{ transform: `translateX(-${index * 100}%)` }}>
          {slides.map((s, i) => (
            <div key={s.title} ref={(el) => { refs.current[i] = el }} className="w-full shrink-0 print:mb-6" inert={i !== index} aria-hidden={i !== index}>
              <h3 className="hidden px-4 pb-2 text-base font-bold print:block">{s.title}</h3>
              {s.content}
            </div>
          ))}
        </div>
      </div>
    </Card>
  )
}

/** Servicios con estados de solicitud propios de la cita (pendiente, aprobada, finalizada…). */
const STATUS_SERVICES = [
  { key: 'asesoria', label: 'Asesoría', title: 'Asesorías' },
  { key: 'capacitacion', label: 'Capacitación', title: 'Capacitaciones' },
] as const
/** Tipos de usuario en el orden de la tabla (el backend registra STUDENT, TEACHER y ADMINISTRATIVE). */
const USER_TYPES: { title: string; re: RegExp }[] = [
  { title: 'Estudiantes', re: /estudiante/i },
  { title: 'Docentes', re: /docente/i },
  { title: 'Administrativos', re: /administrativ/i },
]

/**
 * Tablas de datos del reporte: uso de servicios, histórico mensual, estado de asesorías y capacitaciones,
 * tipo de usuario y facultad/programa. La modalidad solo se muestra como gráfico.
 */
function StatsTables({ r, filters }: { r: StatsReport; filters: StatsFilters }) {
  const n = (v: number) => v.toLocaleString('es-CO')
  const pct = (v: number) => (r.total ? `${((v / r.total) * 100).toFixed(1)} %` : '—')
  const all = filters.service === 'todos'

  // Histórico: desde el primer mes con registros. El backend acepta como máximo dos años por consulta.
  const historyFilters = { ...filters, from: addDaysISO(today(), -(STATS_MAX_RANGE_DAYS - 1)), to: today() }
  const history = useQuery({ queryKey: qk.stats(historyFilters), queryFn: () => services.statistics.getReport(historyFilters) })

  // Estado por servicio: el mismo resumen filtrado por asesorías y por capacitaciones (comparte caché con los cruces).
  const statusServices = STATUS_SERVICES.filter((s) => all || filters.service === s.key)
  const statusQueries = useQueries({
    queries: STATUS_SERVICES.map((s) => {
      const f = { ...filters, service: s.key }
      return { queryKey: qk.stats(f), queryFn: () => services.statistics.getReport(f), enabled: all || filters.service === s.key }
    }),
  })

  // 1. Uso de servicios
  const serviceRows: TableRow[] = [
    ...(all ? SERVICES.map((s) => ({ label: s.label, title: s.title as string })) : r.byService.map((p) => ({ label: p.label, title: SERVICES.find((s) => s.label === p.label)?.title ?? p.label })))
      .map(({ label, title }) => {
        const v = r.byService.find((p) => p.label === label)?.value ?? 0
        return { key: label, cells: [title, n(v), pct(v)] }
      }),
    { key: 'total', kind: 'total', cells: ['Total', n(r.total), '100 %'] },
  ]

  // 2. Histórico mensual
  const monthsContent = (() => {
    if (history.isLoading) return <LoadingState label="Consultando el histórico…" />
    const h = history.data
    if (!h) return <EmptyState icon="info" title="No pudimos cargar el histórico" description={history.error instanceof Error ? history.error.message : undefined} />
    const months = [...h.byMonth].sort((a, b) => a.label.localeCompare(b.label))
    const first = months.findIndex((m) => m.value > 0)
    const list = first < 0 ? [] : months.slice(first)
    if (!list.length) return <EmptyState icon="bar-chart" title="Sin registros" description="Aún no hay usos con estos filtros." />
    const split = all && !!h.byServiceMonth
    const of = (label: string, ym: string) => h.byServiceMonth?.[label]?.find((p) => p.label === ym)?.value ?? 0
    const headers = split ? ['Mes', ...SERVICES.map((s) => s.title), 'Total'] : ['Mes', 'Usos']
    const rows: TableRow[] = list.map((m) => ({
      key: m.label,
      cells: [<span className="capitalize">{monthLabel(m.label)}</span>, ...(split ? SERVICES.map((s) => n(of(s.label, m.label))) : []), n(m.value)],
    }))
    const total = list.reduce((a, m) => a + m.value, 0)
    rows.push({ key: 'total', kind: 'total', cells: ['Total', ...(split ? SERVICES.map((s) => n(list.reduce((a, m) => a + of(s.label, m.label), 0))) : []), n(total)] })
    return (
      <>
        <StatTable caption="Usos por mes" headers={headers} rows={rows} />
        <p className="px-4 pt-3 text-xs text-ink-soft">Desde {monthLabel(list[0].label)}, el primer mes con registros (el sistema permite consultar hasta dos años atrás). No depende del periodo elegido; sí de los demás filtros.</p>
      </>
    )
  })()

  // 3. Estado de asesorías y capacitaciones
  const statusContent = (() => {
    if (!statusServices.length) return <EmptyState icon="info" title="No aplica a este servicio" description="Este cuadro muestra el estado de las asesorías y capacitaciones. Cambia el filtro de servicio para verlo." />
    const qs = STATUS_SERVICES.map((s, i) => ({ ...s, q: statusQueries[i] })).filter((s) => statusServices.some((x) => x.key === s.key))
    if (qs.some((s) => s.q.isLoading)) return <LoadingState label="Consultando los estados…" />
    if (qs.some((s) => !s.q.data)) return <EmptyState icon="info" title="No pudimos cargar los estados" />
    const valueOf = (s: (typeof qs)[number], status: string) => s.q.data!.byStatus.find((p) => p.label === status)?.value ?? 0
    const labels = [...new Set(qs.flatMap((s) => s.q.data!.byStatus.map((p) => p.label)))]
    if (!labels.length) return <EmptyState icon="bar-chart" title="Sin solicitudes" description="No hay asesorías ni capacitaciones en el periodo con estos filtros." />
    const order = STATUSES.map(([, l]) => l)
    labels.sort((a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99))
    const multi = qs.length > 1
    const rows: TableRow[] = labels.map((l) => {
      const vs = qs.map((s) => valueOf(s, l))
      return { key: l, cells: [l, ...vs.map(n), ...(multi ? [n(vs.reduce((a, b) => a + b, 0))] : [])] }
    })
    const totals = qs.map((s) => s.q.data!.total)
    rows.push({ key: 'total', kind: 'total', cells: ['Total', ...totals.map(n), ...(multi ? [n(totals.reduce((a, b) => a + b, 0))] : [])] })
    return <StatTable caption="Estado de asesorías y capacitaciones" headers={['Estado', ...qs.map((s) => s.title), ...(multi ? ['Total'] : [])]} rows={rows} />
  })()

  // 4. Tipo de usuario
  const matched = new Set<string>()
  const userRows: TableRow[] = USER_TYPES.map(({ title, re }) => {
    const pts = r.byUserType.filter((p) => re.test(p.label))
    pts.forEach((p) => matched.add(p.label))
    const v = pts.reduce((a, p) => a + p.value, 0)
    return { key: title, cells: [title, n(v), pct(v)] }
  })
  for (const p of r.byUserType.filter((x) => !matched.has(x.label))) userRows.push({ key: p.label, cells: [p.label, n(p.value), pct(p.value)] })
  userRows.push({ key: 'total', kind: 'total', cells: ['Total', n(r.total), '100 %'] })

  // 5. Facultad y programa: cada programa dentro de su facultad, con el subtotal de la facultad.
  const facultyRows = useMemo(() => {
    const groups = new Map<string, StatsPoint[]>()
    for (const p of r.byProgram) {
      const f = /no informad/i.test(p.label) ? 'No informada' : facultyOf(p.label) || 'Otra'
      groups.set(f, [...(groups.get(f) ?? []), p])
    }
    const sum = (ps: StatsPoint[]) => ps.reduce((a, p) => a + p.value, 0)
    const last = (f: string) => Number(f === 'No informada' || f === 'Otra')
    return [...groups]
      .sort((a, b) => last(a[0]) - last(b[0]) || sum(b[1]) - sum(a[1]))
      .flatMap(([f, ps]): TableRow[] => [
        { key: `f|${f}`, kind: 'group', cells: [f, n(sum(ps)), pct(sum(ps))] },
        ...(f === 'No informada' ? [] : [...ps].sort((a, b) => b.value - a.value).map((p) => ({ key: `p|${f}|${p.label}`, cells: [<span className="pl-4 font-normal">{p.label}</span>, n(p.value), pct(p.value)] }))),
      ])
  }, [r]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <TablesCarousel
      slides={[
        { title: 'Uso de servicios', subtitle: 'Usos de cada servicio en el periodo', content: <StatTable caption="Uso de servicios" headers={['Servicio', 'Usos', '% del total']} rows={serviceRows} /> },
        { title: 'Usos por mes', subtitle: 'Todos los meses desde que se empezaron a usar los servicios', content: monthsContent },
        { title: 'Estado de asesorías y capacitaciones', subtitle: 'Solicitudes del periodo según su estado', content: statusContent },
        {
          title: 'Uso por tipo de usuario',
          subtitle: 'Estudiantes, docentes y administrativos',
          content: <StatTable caption="Uso por tipo de usuario" headers={['Tipo de usuario', 'Usos', '% del total']} rows={userRows} />,
        },
        {
          title: 'Uso por facultad y programa',
          subtitle: 'Cada programa dentro de su facultad',
          content: facultyRows.length ? <StatTable caption="Uso por facultad y programa" headers={['Facultad / programa', 'Usos', '% del total']} rows={facultyRows} /> : <EmptyState icon="building" title="Sin programas informados" />,
        },
      ]}
    />
  )
}
