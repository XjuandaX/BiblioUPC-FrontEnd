import { useMemo, useState } from 'react'
import { eachDayOfInterval, endOfMonth, getDay, parseISO, startOfMonth } from 'date-fns'
import type { Appointment } from '@/types'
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
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { FormField, Textarea } from '@/components/ui/FormField'
import { WeekNav } from '@/components/calendar/WeekGrid'
import { RescheduleModal } from '@/components/domain/RescheduleModal'
import { useAuth } from '@/context/AuthContext'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { ALL_ADVISORY_TIMES, WEEK_DAYS } from '@/config/schedule'
import { addDaysISO, fmt, fmtTime, mondayOf, toISODate, today } from '@/utils/dates'
import { cn } from '@/utils/misc'

type Status = Appointment['status']
const STATUSES: Status[] = ['Agendada', 'Completada', 'Inasistencia', 'Cancelada', 'Rechazada']

/** Colores del calendario por estado de la cita (mismo lenguaje visual que el calendario de agendamiento). */
const chip: Record<Status, string> = {
  Agendada: 'bg-emerald-200/80 text-brand-900 hover:bg-emerald-300',
  Completada: 'bg-sky-100 text-sky-900 hover:bg-sky-200',
  Inasistencia: 'bg-amber-100 text-amber-900 hover:bg-amber-200',
  Cancelada: 'bg-slate-100 text-slate-500 line-through hover:bg-slate-200',
  Rechazada: 'bg-slate-100 text-slate-500 line-through hover:bg-slate-200',
}
const legend: { label: string; cls: string }[] = [
  { label: 'Agendada', cls: chip.Agendada },
  { label: 'Completada', cls: chip.Completada },
  { label: 'Inasistencia', cls: chip.Inasistencia },
  { label: 'Cancelada o rechazada', cls: 'bg-slate-100' },
]

const firstName = (name: string) => name.split(' ')[0] || 'Solicitante'
/** ¿Ya empezó la cita? El resultado solo se registra desde la hora de inicio (HU-15, CA3). */
const started = (a: Appointment) => new Date(`${a.date}T${a.time}`).getTime() <= Date.now()

/** Detalle de una cita con las acciones del personal: resultado, inasistencia, cambiar fecha y rechazar. */
function AppointmentModal({ appt, onClose, onReschedule }: { appt: Appointment | null; onClose: () => void; onReschedule: (a: Appointment) => void }) {
  const [result, setResult] = useState('')
  const [touched, setTouched] = useState(false)
  const [rejecting, setRejecting] = useState(false)
  const reset = () => { setResult(''); setTouched(false) }
  const done = { invalidate: ['appointments', 'agenda', 'requests', 'slots'], onSuccess: () => { reset(); setRejecting(false); onClose() } }
  const save = useAction((r: string) => services.advisory.recordResult(appt!.id, r), { ...done, success: 'Resultado registrado.' })
  const noShow = useAction(() => services.advisory.markNoShow(appt!.id, result), { ...done, success: 'Inasistencia registrada.' })
  const reject = useAction((reason: string) => services.advisory.rejectAppointment(appt!.id, reason), { ...done, success: 'Cita rechazada. Se avisó al solicitante.' })
  const invalid = result.trim().length < 5
  const scheduled = appt?.status === 'Agendada'
  const canRecord = !!appt && scheduled && started(appt)
  const canChange = !!appt && scheduled && !started(appt)

  return (
    <>
      <Modal
        open={!!appt && !rejecting}
        size="lg"
        onClose={() => { reset(); onClose() }}
        title={appt ? `Cita ${appt.id}` : ''}
        description={appt ? `${appt.topicName} · ${fmt(appt.date, "EEEE d 'de' MMMM")}, ${fmtTime(appt.time)}` : undefined}
        footer={
          <>
            <Button variant="ghost" onClick={() => { reset(); onClose() }}>Cerrar</Button>
            {canChange && <Button variant="dangerSoft" icon="x-circle" onClick={() => setRejecting(true)}>Rechazar</Button>}
            {canChange && <Button variant="soft" icon="calendar-days" onClick={() => appt && onReschedule(appt)}>Cambiar fecha y hora</Button>}
            {canRecord && <Button variant="dangerSoft" icon="x-circle" loading={noShow.isPending} onClick={() => noShow.mutate(undefined)}>No asistió</Button>}
            {canRecord && <Button icon="check" loading={save.isPending} onClick={() => (invalid ? setTouched(true) : save.mutate(result.trim()))}>Registrar resultado</Button>}
          </>
        }
      >
        {appt && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center gap-2"><StatusBadge status={appt.status} />{appt.date === today() && <span className="rounded-full bg-lime px-2 py-0.5 text-[10px] font-bold uppercase">Hoy</span>}</div>
            <dl className="grid gap-3 sm:grid-cols-2">
              {[['Solicitante', appt.requesterName], ['Programa', appt.requesterProgram || '—'], ['Correo', appt.requesterEmail || '—'], ['Modalidad', appt.modality]].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-tint p-3"><dt className="text-[11px] font-bold uppercase text-ink-soft">{k}</dt><dd className="break-all font-semibold">{v}</dd></div>
              ))}
            </dl>
            <div><p className="text-[11px] font-bold uppercase text-ink-soft">Necesidad de atención</p><p className="mt-1 border-l-4 border-line pl-3 italic text-ink-soft">{appt.need ? `“${appt.need}”` : 'Sin descripción.'}</p></div>
            {appt.reason && <div className="rounded-xl bg-amber-50 p-3"><p className="text-[11px] font-bold uppercase text-amber-800">Motivo registrado</p><p className="text-amber-900">{appt.reason}</p></div>}
            {canRecord ? (
              <FormField label="Resultado de la atención" required error={touched && invalid ? 'Describe el resultado (mínimo 5 caracteres).' : undefined}>
                {(p) => <Textarea {...p} value={result} onChange={(e) => setResult(e.target.value)} invalid={p['aria-invalid']} placeholder="Temas tratados, recomendaciones, seguimiento…" />}
              </FormField>
            ) : canChange ? (
              <p className="flex gap-2 rounded-xl bg-tint p-3 text-xs text-ink-soft"><Icon name="info" size={16} className="shrink-0 text-brand-700" /> El resultado o la inasistencia se registran desde la hora de inicio. Antes puedes cambiar la fecha y hora o rechazar la cita; el solicitante recibe el aviso.</p>
            ) : appt.result && (
              <div className="rounded-xl bg-brand-50 p-3"><p className="text-[11px] font-bold uppercase text-brand-700">Resultado registrado</p><p>{appt.result}</p></div>
            )}
          </div>
        )}
      </Modal>
      <ConfirmDialog
        open={rejecting}
        title="Rechazar cita"
        message={appt ? `${appt.requesterName} · ${fmt(appt.date, "EEEE d 'de' MMMM")}, ${fmtTime(appt.time)}. El cupo se libera y el solicitante recibe el motivo por correo.` : undefined}
        reasonLabel="Motivo del rechazo"
        confirmLabel="Rechazar cita"
        tone="danger"
        loading={reject.isPending}
        onCancel={() => setRejecting(false)}
        onConfirm={(reason) => reject.mutate(reason)}
      />
    </>
  )
}

/** Calendario de la agenda: todas las citas del periodo, por semana (franjas × días) o por mes. */
function AgendaCalendar({ facilitatorId, onOpen }: { facilitatorId?: string; onOpen: (a: Appointment) => void }) {
  const [view, setView] = useState<'semana' | 'mes'>('semana')
  const [week, setWeek] = useState(mondayOf(today()))
  const [month, setMonth] = useState(today().slice(0, 7))
  const [day, setDay] = useState<string>()

  const monthDays = useMemo(() => eachDayOfInterval({ start: startOfMonth(parseISO(`${month}-01`)), end: endOfMonth(parseISO(`${month}-01`)) }).map(toISODate), [month])
  const [from, to] = view === 'semana' ? [week, addDaysISO(week, WEEK_DAYS - 1)] : [monthDays[0], monthDays[monthDays.length - 1]]
  const query = useQuery({ queryKey: ['agenda', from, to, facilitatorId ?? 'todas'], queryFn: () => services.advisory.listAgenda(from, to, facilitatorId) })
  const list = query.data ?? []
  const days = useMemo(() => Array.from({ length: WEEK_DAYS }, (_, i) => addDaysISO(week, i)), [week])
  const at = (d: string, t?: string) => list.filter((a) => a.date === d && (!t || a.time === t))
  const active = (xs: Appointment[]) => xs.filter((a) => a.status !== 'Cancelada' && a.status !== 'Rechazada')
  const shiftMonth = (n: number) => { const d = parseISO(`${month}-01`); d.setMonth(d.getMonth() + n); setMonth(toISODate(d).slice(0, 7)); setDay(undefined) }
  const scheduled = active(list).filter((a) => a.status === 'Agendada').length

  return (
    <div className="mb-6">
      <Card>
        <CardHeading
          icon="calendar-days"
          title="Calendario de citas"
          subtitle={query.isLoading ? 'Consultando la agenda…' : `${active(list).length} cita(s) en el periodo · ${scheduled} por atender`}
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
          <div className="overflow-x-auto p-1">
            <div className="grid min-w-[40rem] gap-1.5" style={{ gridTemplateColumns: `5.5rem repeat(${WEEK_DAYS}, minmax(0, 1fr))` }}>
              <div />
              {days.map((d) => <div key={d} className={cn('rounded-lg py-2 text-center text-xs font-bold capitalize', d === today() ? 'bg-brand-700 text-white' : 'bg-tint text-ink-soft')}>{fmt(d, 'EEE d')}</div>)}
              {ALL_ADVISORY_TIMES.map((t) => (
                <div key={t} className="contents">
                  <div className="flex items-center text-xs font-semibold text-ink-soft">{fmtTime(t)}</div>
                  {days.map((d) => {
                    const cell = at(d, t).sort((a, b) => Number(a.status !== 'Agendada') - Number(b.status !== 'Agendada'))
                    return (
                      <div key={d} className={cn('flex min-h-14 flex-col gap-1 rounded-lg p-1', cell.length ? 'bg-white ring-1 ring-line/70' : 'bg-slate-50')}>
                        {cell.slice(0, 2).map((a) => (
                          <button key={a.id} type="button" onClick={() => onOpen(a)} title={`${a.requesterName} · ${a.topicName} · ${a.status}`} className={cn('w-full truncate rounded-md px-1.5 py-1 text-left text-[11px] font-bold transition-colors', chip[a.status])}>
                            {firstName(a.requesterName)}<span className="block truncate text-[10px] font-medium opacity-80">{a.topicName}</span>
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
                const pending = at(d).filter((a) => a.status === 'Agendada').length
                return (
                  <button
                    key={d}
                    type="button"
                    disabled={!at(d).length}
                    aria-pressed={day === d}
                    onClick={() => setDay(d)}
                    aria-label={`${fmt(d, "d 'de' MMMM")}: ${n} cita(s)`}
                    className={cn('flex aspect-square flex-col items-center justify-center rounded-lg text-sm font-bold transition-colors disabled:cursor-default', day === d ? 'bg-lime text-ink ring-2 ring-brand-700' : pending ? 'bg-emerald-100 text-brand-900 hover:bg-emerald-200' : n ? 'bg-sky-50 text-sky-900 hover:bg-sky-100' : 'bg-slate-50 text-slate-400', d === today() && day !== d && 'ring-1 ring-brand-600')}
                  >
                    {Number(d.slice(8))}
                    {n > 0 && <span className="mt-0.5 rounded-full bg-white/80 px-1.5 text-[10px] font-bold">{n}</span>}
                  </button>
                )
              })}
            </div>
            {day && (
              <div className="mt-5 border-t border-line pt-4">
                <p className="mb-2 text-sm font-bold first-letter:uppercase">{fmt(day, "EEEE d 'de' MMMM")} — citas del día</p>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {at(day).sort((a, b) => a.time.localeCompare(b.time)).map((a) => (
                    <li key={a.id}>
                      <button type="button" onClick={() => onOpen(a)} className={cn('flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm font-bold', chip[a.status])}>
                        <span className="truncate">{fmtTime(a.time)} · {a.requesterName}<span className="block truncate text-xs font-medium opacity-80">{a.topicName}</span></span>
                        <span className="shrink-0 text-xs font-semibold">{a.status}</span>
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

type Period = 'todas' | 'hoy' | 'semana' | 'proximas' | 'pasadas'

/** RF15 / HU-15: agenda de asesorías con calendario del periodo y, debajo, la lista con búsqueda, filtros y paginación. */
export default function FacilitatorAgendaPage() {
  const { user, role } = useAuth()
  const [open, setOpen] = useState<Appointment | null>(null)
  const [moving, setMoving] = useState<Appointment | null>(null)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('todos')
  const [period, setPeriod] = useState<Period>('todas')
  const [modality, setModality] = useState('todas')
  const [topic, setTopic] = useState('todos')

  // El facilitador ve sus citas; el administrador, todas.
  const facilitatorId = role === 'facilitador' ? user?.id : undefined
  const filter = { agenda: true, facilitatorId }
  const query = useQuery({ queryKey: qk.appointments(filter), queryFn: () => services.advisory.listAppointments(filter) })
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
      return !q || `${a.id} ${a.requesterName} ${a.topicName} ${a.requesterProgram} ${a.requesterEmail}`.toLowerCase().includes(q)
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
      <PageHeader title="Agenda de asesorías" description="Consulta en el calendario todas las citas del periodo y haz clic en una para ver al solicitante, registrar el resultado, cambiar la fecha y hora o rechazarla." />
      <AgendaCalendar facilitatorId={facilitatorId} onOpen={setOpen} />

      <Card padded={false} className="p-2 sm:p-4">
        <h2 className="px-2 pt-2 text-lg font-bold">Todas las citas</h2>
        <ListToolbar search={search} onSearch={setSearch} placeholder="Buscar por solicitante, tema, programa o radicado…">
          <FilterSelect label="Estado" value={status} onChange={setStatus} options={[{ value: 'todos', label: 'Estado: todos' }, ...STATUSES.map((v) => ({ value: v, label: v }))]} />
          <FilterSelect label="Periodo" value={period} onChange={(v) => setPeriod(v as Period)} options={[{ value: 'todas', label: 'Periodo: todas' }, { value: 'hoy', label: 'Hoy' }, { value: 'semana', label: 'Esta semana' }, { value: 'proximas', label: 'Próximas' }, { value: 'pasadas', label: 'Pasadas' }]} />
          <FilterSelect label="Tema" value={topic} onChange={setTopic} options={[{ value: 'todos', label: 'Tema: todos' }, ...topics.map((t) => ({ value: t, label: t }))]} />
          <FilterSelect label="Modalidad" value={modality} onChange={setModality} options={[{ value: 'todas', label: 'Modalidad: todas' }, { value: 'Presencial', label: 'Presencial' }, { value: 'Virtual', label: 'Virtual' }]} />
        </ListToolbar>

        <QueryBoundary query={query}>
          {() =>
            rows.length === 0 ? (
              <EmptyState icon="calendar-days" title="Sin citas" description="No hay citas con esos filtros o búsqueda." />
            ) : (
              <>
                <DataTable
                  caption="Citas de asesoría"
                  rows={pager.slice}
                  rowKey={(a) => a.id}
                  onRowClick={setOpen}
                  columns={[
                    { header: 'Fecha y hora', cell: (a) => <><p className="font-semibold first-letter:uppercase">{fmt(a.date, 'EEE d MMM')}{a.date === today() && <span className="ml-2 rounded-full bg-lime px-2 py-0.5 text-[10px] font-bold uppercase">Hoy</span>}</p><p className="text-xs text-ink-soft">{fmtTime(a.time)}</p></> },
                    { header: 'Solicitante', cell: (a) => <><p className="font-semibold">{a.requesterName}</p><p className="font-mono text-xs text-ink-soft">#{a.id}</p></> },
                    { header: 'Tema', cell: (a) => a.topicName },
                    { header: 'Modalidad', cell: (a) => a.modality },
                    { header: 'Estado', cell: (a) => <StatusBadge status={a.status} /> },
                  ]}
                />
                <Pagination page={pager.page} pages={pager.pages} total={pager.total} onChange={pager.setPage} />
              </>
            )
          }
        </QueryBoundary>
      </Card>
      <AppointmentModal appt={open} onClose={() => setOpen(null)} onReschedule={(a) => { setOpen(null); setMoving(a) }} />
      <RescheduleModal asStaff appointment={moving} onClose={() => setMoving(null)} />
    </>
  )
}
