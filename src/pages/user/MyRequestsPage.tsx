import { useMemo, useState } from 'react'
import type { RequestStatus, ServiceKind, ServiceRequest } from '@/types'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Segmented } from '@/components/ui/Segmented'
import { FormField, Select, Input, Textarea } from '@/components/ui/FormField'
import { Modal } from '@/components/ui/Modal'
import { StarRating } from '@/components/ui/StarRating'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { RescheduleModal } from '@/components/domain/RescheduleModal'
import { RequestTimeline } from '@/components/domain/RequestTimeline'
import { useAuth } from '@/context/AuthContext'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { fmt, fmtDateTime, fmtShort, fmtTime } from '@/utils/dates'
import { cn } from '@/utils/misc'

const kindLabels: Record<ServiceKind, string> = { capacitacion: 'Capacitación', asesoria: 'Asesoría', espacio: 'Reserva de espacio', tablet: 'Préstamo de tablet', deposito: 'Depósito de trabajo' }
const kindTone: Record<ServiceKind, string> = { capacitacion: 'border-l-capacitaciones', asesoria: 'border-l-asesorias', espacio: 'border-l-espacios-ink', tablet: 'border-l-tablets', deposito: 'border-l-brand-700' }
const statuses: RequestStatus[] = ['Pendiente', 'En revisión', 'Aprobada', 'Rechazada', 'Completada', 'Cancelada']
const statusFilterLabel: Partial<Record<RequestStatus, string>> = { 'En revisión': 'Fecha propuesta', Completada: 'Finalizada' }
const OPEN: RequestStatus[] = ['Pendiente', 'En revisión', 'Aprobada']

/** Qué se califica: una asesoría o una capacitación finalizada. */
type RateTarget = { kind: 'asesoria' | 'capacitacion'; id: string }

/** Calificación de una asesoría o una capacitación finalizada (1 a 5 y comentario opcional). Se califica una sola vez. */
function RateModal({ target, onClose }: { target: RateTarget | null; onClose: () => void }) {
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [touched, setTouched] = useState(false)
  const close = () => { setRating(0); setComment(''); setTouched(false); onClose() }
  const rate = useAction(
    (v: RateTarget & { rating: number; comment: string }) =>
      (v.kind === 'asesoria' ? services.advisory.rate(v.id, { rating: v.rating, comment: v.comment }) : services.training.rate(v.id, { rating: v.rating, comment: v.comment })).then(() => undefined),
    {
      success: '¡Gracias! Tu calificación quedó registrada.',
      invalidate: ['appointments', 'requests', 'trainingRequests'],
      onSuccess: close,
    },
  )
  const submit = () => (rating < 1 ? setTouched(true) : target && rate.mutate({ ...target, rating, comment }))
  const what = target?.kind === 'capacitacion' ? 'capacitación' : 'asesoría'

  return (
    <Modal open={!!target} title={`Calificar ${what}`} description="¿Cómo te pareció la atención? Solo se puede calificar una vez." onClose={close} footer={<><Button variant="ghost" onClick={close}>Cancelar</Button><Button icon="check" loading={rate.isPending} onClick={submit}>Enviar calificación</Button></>}>
      <div className="space-y-4">
        <div>
          <p className="mb-1.5 text-sm font-semibold">Calificación <span className="text-red-600">*</span></p>
          <StarRating value={rating} onChange={setRating} label={`Calificación de la ${what}`} />
          {touched && rating < 1 && <p role="alert" className="mt-1 text-xs font-medium text-red-600">Elige de 1 a 5 estrellas.</p>}
        </div>
        <FormField label="Comentario (opcional)">
          {(p) => <Textarea {...p} rows={3} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Qué te sirvió, qué se puede mejorar…" />}
        </FormField>
      </div>
    </Modal>
  )
}

/** RF08: consulta unificada del estado y el historial de solicitudes. */
export default function MyRequestsPage() {
  const { user } = useAuth()
  const [status, setStatus] = useState<RequestStatus | 'Todas'>('Todas')
  const [kind, setKind] = useState<ServiceKind | 'todos'>('todos')
  const [from, setFrom] = useState('')
  const [text, setText] = useState('')
  const [selectedId, setSelectedId] = useState<string>()
  const [toCancel, setToCancel] = useState<ServiceRequest | null>(null)
  const [rescheduleId, setRescheduleId] = useState<string | null>(null)

  const query = useQuery({ queryKey: qk.requests(user?.id), queryFn: () => services.requests.listForUser(user!.id), enabled: !!user })
  const appointments = useQuery({ queryKey: qk.appointments({ userId: user?.id }), queryFn: () => services.advisory.listMine(), enabled: !!user })
  // Una asesoría pendiente o aprobada se puede reprogramar (se crea una solicitud nueva).
  const appointmentOf = (id: string) => appointments.data?.find((a) => a.id === id && (a.status === 'Pendiente' || a.status === 'Aprobada')) ?? null
  // Calificación del usuario (backend 2.0.1): una sola vez, cuando la asesoría finalizó y asistió.
  const finishedAppointment = (id: string) => appointments.data?.find((a) => a.id === id && a.status === 'Completada' && a.attended === true) ?? null
  const canRate = (id: string) => { const a = finishedAppointment(id); return !!a && !a.qualityRating }
  // Capacitaciones (2.1.0): se califican una vez, cuando están Finalizadas.
  const trainings = useQuery({ queryKey: [...qk.trainingRequests, 'mine', user?.id], queryFn: () => services.training.listMine(), enabled: !!user })
  const finishedTraining = (id: string) => trainings.data?.find((t) => t.id === id && t.status === 'Completada') ?? null
  const canRateTraining = (id: string) => { const t = finishedTraining(id); return !!t && !t.qualityRating }
  const [rateTarget, setRateTarget] = useState<RateTarget | null>(null)
  const cancel = useAction((v: { id: string; reason?: string }) => services.requests.cancel(v.id, v.reason), {
    success: 'Solicitud cancelada.',
    invalidate: ['requests', 'reservations', 'trainingRequests', 'appointments', 'slots', 'week', 'month', 'loans', 'stats'],
    onSuccess: () => setToCancel(null),
  })
  const answer = useAction((v: { id: string; accept: boolean }) => services.training.answerProposal(v.id, v.accept), {
    success: 'Respuesta registrada.',
    invalidate: ['requests', 'trainingRequests', 'stats'],
  })

  const all = query.data ?? []
  const filtered = useMemo(
    () =>
      all.filter(
        (r) =>
          (status === 'Todas' || r.status === status) &&
          (kind === 'todos' || r.kind === kind) &&
          (!from || r.createdAt.slice(0, 10) >= from) &&
          (!text || `${r.id} ${r.title}`.toLowerCase().includes(text.toLowerCase())),
      ),
    [all, status, kind, from, text],
  )
  const selected = filtered.find((r) => r.id === selectedId) ?? filtered[0]
  // HU-08, CA2: datos propios del servicio e historial de estados de la solicitud seleccionada.
  const detail = useQuery({ queryKey: qk.requestDetail(selected?.id), queryFn: () => services.requests.getDetail(selected!), enabled: !!selected })
  const canCancel = (r: ServiceRequest) => r.cancellable ?? OPEN.includes(r.status)
  const count = (s: RequestStatus) => all.filter((r) => r.status === s).length

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-soft">Consulta el estado, el radicado y la trazabilidad de tus solicitudes y reservas.</p>
        <Button to="/servicios" icon="plus">Nueva solicitud de servicio</Button>
      </div>

      <Card className="mb-6 space-y-4">
        <Segmented
          label="Filtrar por estado"
          value={status}
          onChange={setStatus}
          options={[{ value: 'Todas', label: 'Todas', count: all.length }, ...statuses.map((s) => ({ value: s, label: statusFilterLabel[s] ?? s, count: count(s) }))]}
        />
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="relative sm:col-span-1">
            <span className="sr-only">Buscar por radicado o tema</span>
            <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" size={16} />
            <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Buscar por radicado o tema…" className="pl-9" />
          </label>
          <label>
            <span className="sr-only">Servicio</span>
            <Select value={kind} onChange={(e) => setKind(e.target.value as ServiceKind | 'todos')}>
              <option value="todos">Todos los servicios</option>
              {(Object.keys(kindLabels) as ServiceKind[]).map((k) => <option key={k} value={k}>{kindLabels[k]}</option>)}
            </Select>
          </label>
          <label>
            <span className="sr-only">Radicadas desde</span>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="Radicadas desde" />
          </label>
        </div>
      </Card>

      <QueryBoundary query={query} isEmpty={() => filtered.length === 0} empty={<EmptyState icon="clipboard-list" title={all.length ? 'No encontramos solicitudes' : 'Aún no tienes solicitudes'} description={all.length ? 'Cambia los filtros para ver otras solicitudes.' : 'Cuando solicites un servicio (capacitación, asesoría, espacio o tablet) lo verás aquí con su estado.'} action={<Button to="/servicios">Ver servicios</Button>} />}>
        {() => (
          <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
            <ul className="space-y-3" aria-label="Solicitudes registradas">
              {filtered.map((r) => (
                <li key={r.id}>
                  <button type="button" onClick={() => setSelectedId(r.id)} aria-pressed={selected?.id === r.id} className={cn('w-full rounded-2xl border border-l-4 bg-white p-4 text-left transition-shadow hover:shadow-md', kindTone[r.kind], selected?.id === r.id ? 'border-brand-600 shadow-md' : 'border-line/70')}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-ink-soft">{kindLabels[r.kind]}</span>
                      <StatusBadge status={r.statusLabel ?? r.status} />
                    </div>
                    <p className="mt-1 font-bold">{r.title}</p>
                    <p className="font-mono text-xs text-ink-soft">Radicado: #{r.id}</p>
                    <p className="mt-2 text-xs text-ink-soft">Radicada: {fmtDateTime(r.createdAt)}</p>
                    {r.awaitingAnswer && <p className="mt-2 text-xs font-bold text-sky-700">Te propusieron una nueva fecha: responde en el detalle.</p>}
                    {r.kind === 'asesoria' && canRate(r.id) && <p className="mt-2 flex items-center gap-1 text-xs font-bold text-amber-700"><Icon name="star" size={14} className="fill-current" /> Califica tu asesoría.</p>}
                  </button>
                </li>
              ))}
            </ul>

            {selected && (
              <Card className="h-fit lg:sticky lg:top-32">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="font-mono text-xl font-extrabold">#{selected.id}</h2>
                  <StatusBadge status={selected.statusLabel ?? selected.status} />
                </div>
                <p className="mt-1 text-sm text-ink-soft">Fecha de radicación: {fmtDateTime(selected.createdAt)}</p>
                <div className="mt-4 rounded-xl bg-tint p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-brand-700">{kindLabels[selected.kind]}</p>
                  <p className="text-lg font-extrabold">{selected.title}</p>
                </div>
                <dl className="mt-4 grid gap-3 sm:grid-cols-2 text-sm">
                  <div className="rounded-xl bg-tint p-3"><dt className="text-[11px] font-bold uppercase text-ink-soft">Fecha programada</dt><dd className="font-semibold">{selected.scheduledFor ? fmt(selected.scheduledFor, "EEEE d 'de' MMMM, yyyy") : 'Por definir'}</dd></div>
                  {detail.data?.closedAt ? (
                    <div className="rounded-xl bg-tint p-3"><dt className="text-[11px] font-bold uppercase text-ink-soft">Cerrada</dt><dd className="font-semibold">{fmtDateTime(detail.data.closedAt)}</dd></div>
                  ) : (
                    <div className="rounded-xl bg-tint p-3"><dt className="text-[11px] font-bold uppercase text-ink-soft">Última actualización</dt><dd className="font-semibold">{fmtDateTime(detail.data?.history.at(-1)?.at ?? selected.updatedAt)}</dd></div>
                  )}
                  {detail.data?.fields.map((f) => (
                    <div key={f.label} className={cn('rounded-xl border border-line/70 p-3', f.value.length > 60 && 'sm:col-span-2')}><dt className="text-[11px] font-bold uppercase text-ink-soft">{f.label}</dt><dd className="font-semibold">{f.value}</dd></div>
                  ))}
                </dl>
                {detail.isLoading && <p className="mt-3 text-xs text-ink-soft">Cargando detalle…</p>}
                {detail.isError && <p className="mt-3 text-xs text-red-700">No se pudo cargar el detalle de la solicitud.</p>}
                {detail.data?.proposal && (
                  <div className="mt-4 rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900">
                    <p className="font-bold">La Biblioteca propone una nueva fecha</p>
                    <p className="mt-1">{fmtShort(detail.data.proposal.date)}{detail.data.proposal.time && ` · ${fmtTime(detail.data.proposal.time)}`}. Si la aceptas, tu solicitud queda aprobada con esa fecha; si no, vuelve a revisión con tu fecha original.</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button size="sm" icon="check" loading={answer.isPending && answer.variables?.accept} disabled={answer.isPending} onClick={() => answer.mutate({ id: selected.id, accept: true })}>Aceptar fecha</Button>
                      <Button size="sm" variant="ghost" loading={answer.isPending && !answer.variables?.accept} disabled={answer.isPending} onClick={() => answer.mutate({ id: selected.id, accept: false })}>No me sirve</Button>
                    </div>
                  </div>
                )}
                {!detail.data && selected.reason && (
                  <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                    <p className="font-bold">{selected.status === 'Rechazada' ? 'Motivo del rechazo' : 'Observación'}</p>
                    <p>{selected.reason}</p>
                  </div>
                )}
                {(() => {
                  const rated = selected.kind === 'asesoria' ? finishedAppointment(selected.id) : selected.kind === 'capacitacion' ? finishedTraining(selected.id) : null
                  return rated?.qualityRating ? (
                    <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                      <p className="flex flex-wrap items-center gap-2 font-bold">Tu calificación: <StarRating value={rated.qualityRating} label="Tu calificación" /></p>
                      {rated.qualityComment && <p className="mt-1 italic">“{rated.qualityComment}”</p>}
                    </div>
                  ) : null
                })()}
                <div className="mt-5 flex flex-wrap gap-2">
                  {selected.kind === 'asesoria' && canRate(selected.id) && <Button icon="star" onClick={() => setRateTarget({ kind: 'asesoria', id: selected.id })}>Calificar</Button>}
                  {selected.kind === 'capacitacion' && canRateTraining(selected.id) && <Button icon="star" onClick={() => setRateTarget({ kind: 'capacitacion', id: selected.id })}>Calificar</Button>}
                  {selected.kind === 'asesoria' && appointmentOf(selected.id) && (
                    <Button variant="soft" icon="calendar-days" onClick={() => setRescheduleId(selected.id)}>Reprogramar</Button>
                  )}
                  {canCancel(selected) && (
                    <Button variant="dangerSoft" icon="x-circle" onClick={() => setToCancel(selected)}>Cancelar solicitud</Button>
                  )}
                  {selected.status === 'Rechazada' && selected.kind === 'espacio' && <Button to="/espacios" icon="door-open">Solicitar otro espacio</Button>}
                </div>
                {detail.data && detail.data.history.length > 0 && (
                  <div className="mt-6">
                    <h3 className="mb-3 text-sm font-extrabold">Historial</h3>
                    <RequestTimeline history={detail.data.history} />
                  </div>
                )}
              </Card>
            )}
          </div>
        )}
      </QueryBoundary>

      <RateModal target={rateTarget} onClose={() => setRateTarget(null)} />
      <RescheduleModal appointment={rescheduleId ? appointmentOf(rescheduleId) : null} onClose={() => setRescheduleId(null)} onDone={(created) => setSelectedId(created.id)} />
      <ConfirmDialog
        open={!!toCancel}
        title="¿Cancelar esta solicitud?"
        message={toCancel ? `Se cancelará ${toCancel.title} (#${toCancel.id}). Esta acción no se puede deshacer.` : undefined}
        confirmLabel="Sí, cancelar"
        tone="danger"
        reasonLabel={toCancel?.kind === 'capacitacion' ? 'Motivo de la cancelación' : undefined}
        loading={cancel.isPending}
        onConfirm={(reason) => toCancel && cancel.mutate({ id: toCancel.id, reason })}
        onCancel={() => setToCancel(null)}
      />
    </>
  )
}
