import { useEffect, useMemo, useState } from 'react'
import { eachDayOfInterval, endOfMonth, getDay, parseISO, startOfMonth } from 'date-fns'
import type { Appointment, AppointmentStatus } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardHeading } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { DataTable } from '@/components/ui/DataTable'
import { ListToolbar, FilterSelect } from '@/components/ui/ListToolbar'
import { Pagination, usePagination } from '@/components/ui/Pagination'
import { Segmented } from '@/components/ui/Segmented'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, LoadingState, QueryBoundary } from '@/components/ui/States'
import { Modal } from '@/components/ui/Modal'
import { FormField, Textarea } from '@/components/ui/FormField'
import { useScrollToToday, WeekNav } from '@/components/calendar/WeekGrid'
import { AttendanceQrModal } from '@/components/domain/AttendanceQrModal'
import { StarRating } from '@/components/ui/StarRating'
import { useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { ALL_ADVISORY_TIMES, WEEK_DAYS } from '@/config/schedule'
import { addDaysISO, fmt, fmtTime, mondayOf, toISODate, today } from '@/utils/dates'
import { cn } from '@/utils/misc'

type Status = Extract<AppointmentStatus, 'Aprobada' | 'Completada' | 'Inasistencia' | 'Cancelada'>
const STATUSES: Status[] = ['Aprobada', 'Completada', 'Inasistencia', 'Cancelada']

/** Colores del calendario por estado de la cita. */
const chip: Record<string, string> = {
  Aprobada: 'bg-emerald-200/80 text-brand-900 hover:bg-emerald-300',
  Completada: 'bg-sky-100 text-sky-900 hover:bg-sky-200',
  Inasistencia: 'bg-amber-100 text-amber-900 hover:bg-amber-200',
  Cancelada: 'bg-slate-100 text-slate-500 line-through hover:bg-slate-200',
  Rechazada: 'bg-slate-100 text-slate-500 line-through hover:bg-slate-200',
  Pendiente: 'bg-slate-100 text-slate-500',
}
const legend = [
  { label: 'Por atender', cls: chip.Aprobada },
  { label: 'Completada', cls: chip.Completada },
  { label: 'Inasistencia', cls: chip.Inasistencia },
  { label: 'Cancelada', cls: 'bg-slate-100' },
]
const statusLabel = (s: AppointmentStatus) => (s === 'Aprobada' ? 'Por atender' : s)

const requesterOf = (a: Appointment) => a.requester?.name || 'Solicitante'
const firstName = (a: Appointment) => requesterOf(a).split(' ')[0]
/** ¿Ya empezó la cita? La asistencia solo se registra desde la hora de inicio (HU-15, CA3). */
const started = (a: Appointment) => !!a.date && new Date(`${a.date}T${a.time}`).getTime() <= Date.now()
/** Fila del calendario (franjas de 1 hora): una cita de las 9:30 se muestra en la de las 9:00. */
const hourOf = (time: string) => `${time.slice(0, 2)}:00`

/** Agenda: lo aprobado y lo ya registrado que atiende el usuario, en las semanas que cubren el periodo. */
const agendaKey = (from: string, to: string) => ['agenda', from, to] as const

/** Detalle de una cita: solicitante, grupo, necesidad, enlace; registrar (o corregir) la asistencia y mostrar el QR. */
function AppointmentModal({ appt, onClose }: { appt: Appointment | null; onClose: () => void }) {
  const [attended, setAttended] = useState(true)
  const [result, setResult] = useState('')
  const [editing, setEditing] = useState(false)
  const [qr, setQr] = useState<number | null>(null)
  const detail = useQuery({ queryKey: ['agenda', 'detail', appt?.id], queryFn: () => services.advisory.getAgendaDetail(appt!.id), enabled: !!appt })
  const a = detail.data ? { ...appt!, ...detail.data, requestId: detail.data.requestId ?? appt?.requestId } : appt

  useEffect(() => {
    setEditing(false)
    setAttended(appt?.attended !== false)
    setResult(appt?.result ?? '')
  }, [appt?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // El facilitador solo registra la asistencia y sus notas: la calificación la da quien pidió la asesoría.
  const save = useAction(() => services.advisory.record(appt!.id, { attended, result: result.trim() }), {
    success: attended ? 'Asistencia registrada.' : 'Inasistencia registrada.',
    invalidate: ['agenda', 'appointments', 'requests', 'advisoryInbox'],
    onSuccess: () => { setEditing(false); onClose() },
  })
  const recorded = a?.status === 'Completada' || a?.status === 'Inasistencia'
  // Antes de la hora de inicio el backend no deja registrar: el botón se muestra deshabilitado y se habilita solo
  // al llegar la hora (se revisa cada 30 s mientras el detalle está abierto).
  const [, setTick] = useState(0)
  const waiting = !!a && a.status === 'Aprobada' && !started(a)
  useEffect(() => {
    if (!waiting) return
    const id = setInterval(() => setTick((n) => n + 1), 30_000)
    return () => clearInterval(id)
  }, [waiting])
  const canRecord = !!a && started(a) && (a.status === 'Aprobada' || (recorded && editing))

  const fields: [string, string | undefined][] = a
    ? [
        ['Solicitante', a.requester?.name],
        ['Correo', a.requester?.email],
        ['Programa', a.program],
        ['Semestre', a.semester],
        ['Asignatura o proyecto', a.subject],
        ['Modalidad', a.modality],
        ['Personas', String(a.groupSize)],
        ['Integrantes', a.members.join(', ')],
      ]
    : []

  return (
    <>
      <Modal
        open={!!appt && qr === null}
        size="lg"
        onClose={onClose}
        title={a ? `Asesoría ${a.id}` : ''}
        description={a ? `${a.topicName} · ${fmt(a.date, "EEEE d 'de' MMMM")}, ${fmtTime(a.time)}${a.endTime ? ` – ${fmtTime(a.endTime)}` : ''}` : undefined}
        footer={
          <>
            <Button variant="ghost" onClick={onClose}>Cerrar</Button>
            {a?.requestId && a.status !== 'Cancelada' && <Button variant="soft" icon="qr-code" onClick={() => setQr(a.requestId!)}>QR de asistencia</Button>}
            {a && recorded && !editing && started(a) && <Button variant="soft" icon="pencil" onClick={() => setEditing(true)}>Corregir registro</Button>}
            {canRecord && <Button icon="check" loading={save.isPending} onClick={() => save.mutate(undefined)}>Guardar registro</Button>}
            {waiting && <Button icon="check" disabled title={`Disponible desde las ${fmtTime(a!.time)}`}>Guardar registro</Button>}
          </>
        }
      >
        {a && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center gap-2"><StatusBadge status={a.statusLabel ?? statusLabel(a.status)} tone={a.status === 'Aprobada' ? 'blue' : undefined} />{a.date === today() && <span className="rounded-full bg-lime px-2 py-0.5 text-[10px] font-bold uppercase">Hoy</span>}</div>
            {a.virtualLink && (
              <a href={a.virtualLink} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 p-3 font-semibold text-brand-800 hover:underline"><Icon name="video" size={18} /> Abrir la sesión virtual<span className="truncate text-xs font-normal text-ink-soft">{a.virtualLink}</span></a>
            )}
            {detail.isLoading ? <LoadingState label="Cargando el detalle…" /> : (
              <dl className="grid gap-2 sm:grid-cols-2">
                {fields.filter(([, v]) => v).map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-tint p-3"><dt className="text-[11px] font-bold uppercase text-ink-soft">{k}</dt><dd className="break-words font-semibold">{v}</dd></div>
                ))}
              </dl>
            )}
            <div><p className="text-[11px] font-bold uppercase text-ink-soft">Necesidad de atención</p><p className="mt-1 border-l-4 border-line pl-3 italic text-ink-soft">{a.need ? `“${a.need}”` : 'Sin descripción.'}</p></div>
            {canRecord ? (
              <div className="space-y-3 rounded-xl border border-line/70 p-4">
                <Segmented label="Asistencia" value={attended ? 'si' : 'no'} onChange={(v) => setAttended(v === 'si')} options={[{ value: 'si', label: 'Asistió' }, { value: 'no', label: 'No asistió' }]} />
                {attended && <p className="text-xs text-ink-soft">Después de guardar, el usuario podrá calificar la asesoría desde «Mis solicitudes».</p>}
                <FormField label={attended ? 'Notas de la atención' : 'Observación (opcional)'}>
                  {(p) => <Textarea {...p} rows={3} value={result} onChange={(e) => setResult(e.target.value)} placeholder={attended ? 'Temas tratados, recomendaciones, seguimiento…' : 'Ej.: no se conectó a la sesión.'} />}
                </FormField>
              </div>
            ) : a.status === 'Aprobada' ? (
              <p className="flex gap-2 rounded-xl bg-tint p-3 text-xs text-ink-soft"><Icon name="info" size={16} className="shrink-0 text-brand-700" /> «Guardar registro» se habilita a la hora de inicio ({fmtTime(a.time)}): no se puede registrar ni cerrar una asesoría que aún no ha empezado. Durante la sesión puedes mostrar el QR para que los asistentes registren su asistencia.</p>
            ) : recorded && (
              <div className="space-y-1 rounded-xl bg-brand-50 p-3">
                <p className="text-[11px] font-bold uppercase text-brand-700">{a.status === 'Inasistencia' ? 'Inasistencia registrada' : 'Asistencia registrada'}</p>
                {a.result && <p>{a.result}</p>}
                {a.status === 'Completada' && (a.qualityRating ? (
                  <div className="border-t border-brand-100 pt-2">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">Calificación del usuario: <StarRating value={a.qualityRating} label="Calificación del usuario" size="sm" /> {a.qualityRating} de 5</p>
                    {a.qualityComment && <p className="italic text-ink-soft">“{a.qualityComment}”</p>}
                  </div>
                ) : <p className="border-t border-brand-100 pt-2 text-xs text-ink-soft">El usuario aún no ha calificado la asesoría.</p>)}
              </div>
            )}
          </div>
        )}
      </Modal>
      <AttendanceQrModal requestId={qr} title={a ? `${a.topicName} · ${requesterOf(a)}` : undefined} onClose={() => setQr(null)} />
    </>
  )
}

/** Calendario de la agenda por semana (horas × días) o por mes. */
function AgendaCalendar({ onOpen }: { onOpen: (a: Appointment) => void }) {
  const [view, setView] = useState<'semana' | 'mes'>('semana')
  const [week, setWeek] = useState(mondayOf(today()))
  const [month, setMonth] = useState(today().slice(0, 7))
  const [day, setDay] = useState<string>()

  const monthDays = useMemo(() => eachDayOfInterval({ start: startOfMonth(parseISO(`${month}-01`)), end: endOfMonth(parseISO(`${month}-01`)) }).map(toISODate), [month])
  const [from, to] = view === 'semana' ? [week, addDaysISO(week, WEEK_DAYS - 1)] : [monthDays[0], monthDays[monthDays.length - 1]]
  const query = useQuery({ queryKey: agendaKey(from, to), queryFn: () => services.advisory.listAgenda(from, to) })
  const list = query.data ?? []
  const days = useMemo(() => Array.from({ length: WEEK_DAYS }, (_, i) => addDaysISO(week, i)), [week])
  const scroller = useScrollToToday([days, view, query.isLoading])
  const at = (d: string, t?: string) => list.filter((a) => a.date === d && (!t || hourOf(a.time) === t))
  const active = (xs: Appointment[]) => xs.filter((a) => a.status !== 'Cancelada')
  const shiftMonth = (n: number) => { const d = parseISO(`${month}-01`); d.setMonth(d.getMonth() + n); setMonth(toISODate(d).slice(0, 7)); setDay(undefined) }
  const pending = list.filter((a) => a.status === 'Aprobada').length

  return (
    <div className="mb-6">
      <Card>
        <CardHeading
          icon="calendar-days"
          title="Calendario de asesorías"
          subtitle={query.isLoading ? 'Consultando la agenda…' : `${active(list).length} asesoría(s) en el periodo · ${pending} por atender`}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Segmented label="Tipo de vista" value={view} onChange={(v) => { setView(v); setDay(undefined) }} options={[{ value: 'semana', label: 'Semanal' }, { value: 'mes', label: 'Mensual' }]} />
              {view === 'semana' ? (
                <WeekNav label={`${fmt(week, 'd')} al ${fmt(addDaysISO(week, WEEK_DAYS - 1), "d 'de' MMM, yyyy")}`} onPrev={() => setWeek(addDaysISO(week, -7))} onNext={() => setWeek(addDaysISO(week, 7))} />
              ) : (
                <div className="flex items-center gap-1 rounded-xl border border-line bg-white p-1">
                  <button type="button" aria-label="Mes anterior" onClick={() => shiftMonth(-1)} className="grid size-9 place-items-center rounded-lg hover:bg-tint"><Icon name="chevron-left" /></button>
                  <span className="min-w-36 px-2 text-center text-sm font-semibold capitalize">{fmt(`${month}-01`, "MMMM 'de' yyyy")}</span>
                  <button type="button" aria-label="Mes siguiente" onClick={() => shiftMonth(1)} className="grid size-9 place-items-center rounded-lg hover:bg-tint"><Icon name="chevron-right" /></button>
                </div>
              )}
            </div>
          }
        />
        {query.isLoading ? <LoadingState label="Consultando la agenda…" /> : query.isError ? (
          <EmptyState icon="info" title="No pudimos cargar la agenda" description={query.error instanceof Error ? query.error.message : undefined} action={<Button variant="soft" icon="refresh" onClick={() => query.refetch()}>Reintentar</Button>} />
        ) : view === 'semana' ? (
          <div ref={scroller} className="overflow-x-auto p-1">
            <div className="grid min-w-[40rem] gap-1.5" style={{ gridTemplateColumns: `5.5rem repeat(${WEEK_DAYS}, minmax(0, 1fr))` }}>
              <div data-sticky-col className="sticky left-0 z-10 bg-white" />
              {days.map((d) => <div key={d} data-today={d === today() || undefined} className={cn('rounded-lg py-2 text-center text-xs font-bold capitalize', d === today() ? 'bg-brand-700 text-white' : 'bg-tint text-ink-soft')}>{fmt(d, 'EEE d')}</div>)}
              {ALL_ADVISORY_TIMES.map((t) => (
                <div key={t} className="contents">
                  <div className="sticky left-0 z-10 flex items-center bg-white pr-1 text-xs font-semibold text-ink-soft">{fmtTime(t)}</div>
                  {days.map((d) => {
                    const cell = at(d, t).sort((a, b) => Number(a.status !== 'Aprobada') - Number(b.status !== 'Aprobada'))
                    return (
                      <div key={d} className={cn('flex min-h-14 flex-col gap-1 rounded-lg p-1', cell.length ? 'bg-white ring-1 ring-line/70' : 'bg-slate-50')}>
                        {cell.slice(0, 2).map((a) => (
                          <button key={a.id} type="button" onClick={() => onOpen(a)} title={`${requesterOf(a)} · ${a.topicName} · ${statusLabel(a.status)}`} className={cn('w-full truncate rounded-md px-1.5 py-1 text-left text-[11px] font-bold transition-colors', chip[a.status])}>
                            {fmtTime(a.time)} · {firstName(a)}<span className="block truncate text-[10px] font-medium opacity-80">{a.topicName}</span>
                          </button>
                        ))}
                        {cell.length > 2 && <button type="button" onClick={() => onOpen(cell[2])} className="text-[10px] font-bold text-brand-700 hover:underline">+{cell.length - 2} más</button>}
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div>
            <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-bold text-ink-soft">
              {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => <div key={d} className="py-1">{d}</div>)}
              {Array.from({ length: (getDay(parseISO(monthDays[0])) + 6) % 7 }).map((_, i) => <div key={`o${i}`} />)}
              {monthDays.map((d) => {
                const n = active(at(d)).length
                const toAttend = at(d).filter((a) => a.status === 'Aprobada').length
                return (
                  <button
                    key={d}
                    type="button"
                    disabled={!at(d).length}
                    aria-pressed={day === d}
                    onClick={() => setDay(d)}
                    aria-label={`${fmt(d, "d 'de' MMMM")}: ${n} asesoría(s)`}
                    className={cn('flex aspect-square flex-col items-center justify-center rounded-lg text-sm font-bold transition-colors disabled:cursor-default', day === d ? 'bg-lime text-ink ring-2 ring-brand-700' : toAttend ? 'bg-emerald-100 text-brand-900 hover:bg-emerald-200' : n ? 'bg-sky-50 text-sky-900 hover:bg-sky-100' : 'bg-slate-50 text-slate-400', d === today() && day !== d && 'ring-1 ring-brand-600')}
                  >
                    {Number(d.slice(8))}
                    {n > 0 && <span className="mt-0.5 rounded-full bg-white/80 px-1.5 text-[10px] font-bold">{n}</span>}
                  </button>
                )
              })}
            </div>
            {day && (
              <div className="mt-5 border-t border-line pt-4">
                <p className="mb-2 text-sm font-bold first-letter:uppercase">{fmt(day, "EEEE d 'de' MMMM")} — asesorías del día</p>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {at(day).sort((a, b) => a.time.localeCompare(b.time)).map((a) => (
                    <li key={a.id}>
                      <button type="button" onClick={() => onOpen(a)} className={cn('flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm font-bold', chip[a.status])}>
                        <span className="truncate">{fmtTime(a.time)} · {requesterOf(a)}<span className="block truncate text-xs font-medium opacity-80">{a.topicName}</span></span>
                        <span className="shrink-0 text-xs font-semibold">{statusLabel(a.status)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Card>
      <ul className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 px-2 text-xs font-semibold text-ink-soft">
        {legend.map((l) => <li key={l.label} className="flex items-center gap-2"><span className={cn('size-4 rounded', l.cls)} />{l.label}</li>)}
      </ul>
    </div>
  )
}

type Period = 'proximas' | 'hoy' | 'semana' | 'pasadas' | 'todas'
/** La lista cubre desde 4 semanas atrás hasta 8 semanas adelante. */
const LIST_RANGE = { back: 28, ahead: 56 }

/** RF15 / HU-15: agenda del facilitador con calendario y, debajo, la lista con búsqueda, filtros y paginación. */
export default function FacilitatorAgendaPage() {
  const [open, setOpen] = useState<Appointment | null>(null)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('todos')
  const [period, setPeriod] = useState<Period>('proximas')
  const [modality, setModality] = useState('todas')
  const [topic, setTopic] = useState('todos')

  const from = addDaysISO(today(), -LIST_RANGE.back)
  const to = addDaysISO(today(), LIST_RANGE.ahead)
  const query = useQuery({ queryKey: agendaKey(from, to), queryFn: () => services.advisory.listAgenda(from, to) })
  const topics = useMemo(() => [...new Set((query.data ?? []).map((a) => a.topicName))].sort((a, b) => a.localeCompare(b, 'es')), [query.data])

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    const monday = mondayOf(today())
    const sunday = addDaysISO(monday, 6)
    const list = (query.data ?? []).filter((a) => {
      if (status !== 'todos' && a.status !== status) return false
      if (modality !== 'todas' && a.modality !== modality) return false
      if (topic !== 'todos' && a.topicName !== topic) return false
      if (period === 'hoy' && a.date !== today()) return false
      if (period === 'semana' && (a.date < monday || a.date > sunday)) return false
      if (period === 'proximas' && a.date < today()) return false
      if (period === 'pasadas' && a.date >= today()) return false
      return !q || `${a.id} ${requesterOf(a)} ${a.topicName}`.toLowerCase().includes(q)
    })
    // Primero las próximas (la más cercana arriba) y luego las pasadas (la más reciente arriba).
    return list.sort((a, b) => {
      const ua = a.date >= today()
      const ub = b.date >= today()
      if (ua !== ub) return ua ? -1 : 1
      const ka = `${a.date}${a.time}`
      const kb = `${b.date}${b.time}`
      return ua ? ka.localeCompare(kb) : kb.localeCompare(ka)
    })
  }, [query.data, search, status, period, modality, topic])

  const pager = usePagination(rows, `${search}|${status}|${period}|${modality}|${topic}`)

  return (
    <>
      <PageHeader title="Agenda de asesorías" description="Las asesorías aprobadas que atiendes. Haz clic en una para ver al solicitante y su grupo, abrir el enlace de la sesión, mostrar el QR de asistencia o registrar la asistencia. La calificación la da el usuario después de la sesión." />
      <AgendaCalendar onOpen={setOpen} />

      <Card padded={false} className="p-2 sm:p-4">
        <h2 className="px-2 pt-2 text-lg font-bold">Mis asesorías</h2>
        <ListToolbar search={search} onSearch={setSearch} placeholder="Buscar por solicitante, tema o radicado…">
          <FilterSelect label="Estado" value={status} onChange={setStatus} options={[{ value: 'todos', label: 'Estado: todos' }, ...STATUSES.map((v) => ({ value: v, label: statusLabel(v) }))]} />
          <FilterSelect label="Periodo" value={period} onChange={(v) => setPeriod(v as Period)} options={[{ value: 'proximas', label: 'Próximas' }, { value: 'hoy', label: 'Hoy' }, { value: 'semana', label: 'Esta semana' }, { value: 'pasadas', label: 'Pasadas' }, { value: 'todas', label: 'Periodo: todas' }]} />
          <FilterSelect label="Tema" value={topic} onChange={setTopic} options={[{ value: 'todos', label: 'Tema: todos' }, ...topics.map((t) => ({ value: t, label: t }))]} />
          <FilterSelect label="Modalidad" value={modality} onChange={setModality} options={[{ value: 'todas', label: 'Modalidad: todas' }, { value: 'Presencial', label: 'Presencial' }, { value: 'Virtual', label: 'Virtual' }]} />
        </ListToolbar>

        <QueryBoundary query={query}>
          {() =>
            rows.length === 0 ? (
              <EmptyState icon="calendar-days" title="Sin asesorías" description="No tienes asesorías con esos filtros. Las que la Biblioteca te asigne al aprobar una solicitud aparecerán aquí." />
            ) : (
              <>
                <DataTable
                  caption="Asesorías de la agenda"
                  rows={pager.slice}
                  rowKey={(a) => a.id}
                  onRowClick={setOpen}
                  columns={[
                    { header: 'Fecha y hora', cell: (a) => <><p className="font-semibold first-letter:uppercase">{fmt(a.date, 'EEE d MMM')}{a.date === today() && <span className="ml-2 rounded-full bg-lime px-2 py-0.5 text-[10px] font-bold uppercase">Hoy</span>}</p><p className="text-xs text-ink-soft">{fmtTime(a.time)}{a.endTime && ` – ${fmtTime(a.endTime)}`}</p></> },
                    { header: 'Solicitante', cell: (a) => <><p className="font-semibold">{requesterOf(a)}</p><p className="font-mono text-xs text-ink-soft">#{a.id}{a.groupSize > 1 ? ` · ${a.groupSize} personas` : ''}</p></> },
                    { header: 'Tema', cell: (a) => a.topicName },
                    { header: 'Modalidad', cell: (a) => a.modality },
                    { header: 'Estado', cell: (a) => <StatusBadge status={a.statusLabel ?? statusLabel(a.status)} tone={a.status === 'Aprobada' ? 'blue' : undefined} /> },
                  ]}
                />
                <Pagination page={pager.page} pages={pager.pages} total={pager.total} onChange={pager.setPage} />
              </>
            )
          }
        </QueryBoundary>
      </Card>
      <AppointmentModal appt={open} onClose={() => setOpen(null)} />
    </>
  )
}
