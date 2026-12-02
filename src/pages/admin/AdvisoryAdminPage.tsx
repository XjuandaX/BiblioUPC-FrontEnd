import { rejectCategories, cancelCategories, type RejectCategory, type CancelCategory } from '@/config/reasonCategories'
import { useEffect, useState } from 'react'
import { parseISO } from 'date-fns'
import type { AdvisoryTopic, Appointment, AppointmentStatus } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, LoadingState, QueryBoundary } from '@/components/ui/States'
import { DataTable } from '@/components/ui/DataTable'
import { FilterSelect, ListToolbar } from '@/components/ui/ListToolbar'
import { Pagination } from '@/components/ui/Pagination'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Segmented } from '@/components/ui/Segmented'
import { FormField, Input, Select, Textarea } from '@/components/ui/FormField'
import { RequestTimeline } from '@/components/domain/RequestTimeline'
import { AttendanceQrModal } from '@/components/domain/AttendanceQrModal'
import { educationLevelLabel } from '@/config/academics'
import { advisoryRequestTimes } from '@/config/schedule'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { useServerPage } from '@/hooks/useServerPage'
import { services } from '@/services'
import { fmt, fmtDateTime, fmtShort, fmtTime, today } from '@/utils/dates'

const STATUSES: AppointmentStatus[] = ['Pendiente', 'Aprobada', 'Completada', 'Rechazada', 'Cancelada']
type Tab = 'solicitudes' | 'temas'

/** Fecha que se muestra en la bandeja: la asignada o, mientras está pendiente, la deseada. */
const whenOf = (a: Appointment) =>
  a.date ? { label: `${fmt(a.date, 'EEE d MMM')} · ${fmtTime(a.time)}${a.endTime ? `–${fmtTime(a.endTime)}` : ''}`, desired: false } : { label: `${fmt(a.desiredDate, 'EEE d MMM')} · ${fmtTime(a.desiredTime)}`, desired: true }

/**
 * Asesorías (permiso `advisories.manage_advisories`): la bandeja de solicitudes, donde la Biblioteca aprueba asignando
 * la fecha real (o rechaza o cancela), y los temas de asesoría. Ya no hay jornadas ni franjas que configurar.
 */
export default function AdvisoryAdminPage() {
  const [tab, setTab] = useState<Tab>('solicitudes')
  return (
    <>
      <PageHeader title="Asesorías" description="Revisa las solicitudes de asesoría: al aprobar asignas la fecha, la hora y quién la atiende. Los usuarios proponen una fecha y hora deseadas." />
      <Segmented label="Sección" value={tab} onChange={setTab} className="mb-5" options={[{ value: 'solicitudes', label: 'Solicitudes' }, { value: 'temas', label: 'Temas' }]} />
      {tab === 'solicitudes' ? <Inbox /> : <TopicList />}
    </>
  )
}

function Inbox() {
  const [text, setText] = useState('')
  const [status, setStatus] = useState<AppointmentStatus | 'todos'>('Pendiente')
  const [topicId, setTopicId] = useState('todos')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)

  const topics = useQuery({ queryKey: qk.topics(false), queryFn: () => services.advisory.listTopics() })
  const filter = `${status}|${topicId}|${from}|${to}`
  const pg = useServerPage(
    'advisoryInbox',
    (q) => services.advisory.listInbox({ ...q, status: status === 'todos' ? undefined : status, topicId: topicId === 'todos' ? undefined : topicId, from: from || undefined, to: to || undefined }),
    text,
    { filter, refetchInterval: 30_000 },
  )

  return (
    <Card padded={false} className="p-2 sm:p-4">
      <ListToolbar search={text} onSearch={setText} placeholder="Buscar por nombre o correo del solicitante, o por tema…">
        <FilterSelect label="Estado" value={status} onChange={(v) => setStatus(v as AppointmentStatus | 'todos')} options={[{ value: 'todos', label: 'Estado: todos' }, ...STATUSES.map((s) => ({ value: s, label: s === 'Completada' ? 'Registradas' : `${s}s` }))]} />
        <FilterSelect label="Tema" value={topicId} onChange={setTopicId} options={[{ value: 'todos', label: 'Tema: todos' }, ...(topics.data ?? []).map((t) => ({ value: t.id, label: t.name }))]} />
        <label className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft">Desde<Input type="date" className="h-9 w-40" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft">Hasta<Input type="date" className="h-9 w-40" value={to} onChange={(e) => setTo(e.target.value)} /></label>
      </ListToolbar>
      <QueryBoundary query={pg.query}>
        {() =>
          !pg.rows.length ? (
            <EmptyState icon="headset" title="Sin solicitudes" description={status === 'Pendiente' && !text && !from && !to && topicId === 'todos' ? 'No hay solicitudes pendientes. ¡Todo al día!' : 'Ninguna solicitud coincide con los filtros.'} />
          ) : (
            <>
              <DataTable
                caption="Solicitudes de asesoría"
                rows={pg.rows}
                rowKey={(a) => a.id}
                onRowClick={(a) => setOpenId(a.id)}
                columns={[
                  { header: 'Solicitante', cell: (a) => <><p className="font-semibold">{a.requester?.name ?? '—'}</p><p className="font-mono text-xs text-ink-soft">#{a.id}</p></> },
                  { header: 'Tema', cell: (a) => <><p>{a.topicName}</p><p className="text-xs text-ink-soft">{a.modality} · {a.groupSize} persona(s)</p></> },
                  { header: 'Fecha', cell: (a) => { const w = whenOf(a); return <><p className="font-semibold first-letter:uppercase">{w.label}</p>{w.desired && <p className="text-xs text-ink-soft">Deseada</p>}</> } },
                  { header: 'Estado', cell: (a) => <StatusBadge status={a.statusLabel ?? a.status} /> },
                  { header: '', hideLabelOnMobile: true, cell: (a) => <Button size="sm" variant={a.status === 'Pendiente' ? 'primary' : 'soft'} onClick={() => setOpenId(a.id)}>{a.status === 'Pendiente' ? 'Revisar' : 'Ver'}</Button> },
                ]}
              />
              <Pagination page={pg.page} pages={pg.pages} total={pg.total} onChange={pg.setPage} />
            </>
          )
        }
      </QueryBoundary>
      <RequestModal id={openId} onClose={() => setOpenId(null)} />
    </Card>
  )
}

/** Detalle de una solicitud con su historial y las acciones de la Biblioteca. */
function RequestModal({ id, onClose }: { id: string | null; onClose: () => void }) {
  const [dialog, setDialog] = useState<'aprobar' | 'rechazar' | 'cancelar' | null>(null)
  const [qr, setQr] = useState<number | null>(null)
  const detail = useQuery({ queryKey: ['advisoryInbox', 'detail', id], queryFn: () => services.advisory.getManaged(id!), enabled: !!id })
  const a = detail.data
  const done = { invalidate: ['advisoryInbox', 'appointments', 'agenda', 'requests'], onSuccess: () => setDialog(null) }
  const reject = useAction(({ reason, category }: { reason: string; category?: RejectCategory }) => services.advisory.reject(id!, reason, category), { ...done, success: 'Solicitud rechazada. Se avisó al solicitante.' })
  const cancel = useAction(({ reason, category }: { reason: string; category?: CancelCategory }) => services.advisory.cancelAsStaff(id!, reason, category), { ...done, success: 'Asesoría cancelada. Se avisó al solicitante.' })
  const close = () => { setDialog(null); onClose() }

  const rows: [string, string | undefined][] = a
    ? [
        ['Solicitante', a.requester?.name],
        ['Correo', a.requester?.email],
        ['Tipo de usuario', a.requester?.userType],
        ['Teléfono', a.contactPhone || a.requester?.phone],
        ['Programa', a.program],
        ['Semestre', a.semester],
        ['Facultad', a.faculty],
        ['Nivel de formación', educationLevelLabel(a.educationLevel)],
        ['Asignatura o proyecto', a.subject],
        ['Modalidad', a.modality],
        ['Fecha deseada', `${fmt(a.desiredDate, "EEEE d 'de' MMMM")}, ${fmtTime(a.desiredTime)}`],
        ['Fecha asignada', a.date ? `${fmt(a.date, "EEEE d 'de' MMMM")}, ${fmtTime(a.time)}${a.endTime ? ` – ${fmtTime(a.endTime)}` : ''}` : undefined],
        ['Facilitador', a.facilitatorName],
        ['Enlace virtual', a.virtualLink],
        ['Personas', String(a.groupSize)],
        ['Integrantes', a.members.join(', ')],
        ['Reprogramación de', a.rescheduledFrom],
        ['Calificación del usuario', a.qualityRating ? `${a.qualityRating} de 5${a.qualityComment ? ` · “${a.qualityComment}”` : ''}` : undefined],
      ]
    : []

  return (
    <>
      <Modal
        open={!!id && !dialog}
        size="lg"
        title={a ? `Solicitud ${a.id}` : 'Solicitud de asesoría'}
        description={a ? `${a.topicName} · radicada el ${fmtDateTime(a.createdAt ?? '')}` : undefined}
        onClose={close}
        footer={
          <>
            <Button variant="ghost" onClick={close}>Cerrar</Button>
            {a && (a.status === 'Aprobada' || a.status === 'Completada') && a.requestId && <Button variant="soft" icon="qr-code" onClick={() => setQr(a.requestId!)}>QR de asistencia</Button>}
            {a && (a.status === 'Pendiente' || a.status === 'Aprobada') && <Button variant="ghost" icon="x-circle" onClick={() => setDialog('cancelar')}>Cancelar</Button>}
            {a?.status === 'Pendiente' && <Button variant="dangerSoft" icon="x-circle" onClick={() => setDialog('rechazar')}>Rechazar</Button>}
            {a?.status === 'Pendiente' && <Button icon="check" onClick={() => setDialog('aprobar')}>Aprobar y asignar fecha</Button>}
          </>
        }
      >
        {detail.isLoading ? <LoadingState /> : detail.isError ? (
          <EmptyState icon="info" title="No se pudo cargar la solicitud" description={detail.error instanceof Error ? detail.error.message : undefined} />
        ) : a && (
          <div className="space-y-4 text-sm">
            <StatusBadge status={a.statusLabel ?? a.status} />
            <dl className="grid gap-2 sm:grid-cols-2">
              {rows.filter(([, v]) => v).map(([k, v]) => (
                <div key={k} className="rounded-xl bg-tint p-3"><dt className="text-[11px] font-bold uppercase text-ink-soft">{k}</dt><dd className="break-words font-semibold">{v}</dd></div>
              ))}
            </dl>
            <div><p className="text-[11px] font-bold uppercase text-ink-soft">Necesidad</p><p className="mt-1 border-l-4 border-line pl-3 italic text-ink-soft">“{a.need}”</p></div>
            {a.result && <div className="rounded-xl bg-brand-50 p-3"><p className="text-[11px] font-bold uppercase text-brand-700">Resultado</p><p>{a.result}</p></div>}
            {!!a.history?.length && <div><h3 className="mb-3 text-sm font-extrabold">Historial</h3><RequestTimeline history={a.history} /></div>}
          </div>
        )}
      </Modal>
      {a && <ApproveModal appointment={a} open={dialog === 'aprobar'} onClose={() => setDialog(null)} onDone={close} />}
      <ConfirmDialog open={dialog === 'rechazar'} title="Rechazar solicitud" message="El solicitante recibe el motivo por correo." categories={rejectCategories} reasonLabel="Motivo del rechazo" confirmLabel="Rechazar" tone="danger" loading={reject.isPending} onCancel={() => setDialog(null)} onConfirm={(reason, category) => reject.mutate({ reason, category })} />
      <ConfirmDialog open={dialog === 'cancelar'} title="Cancelar asesoría" message="Se cancela aunque ya esté aprobada; el solicitante recibe el motivo por correo." categories={cancelCategories} reasonLabel="Motivo de la cancelación" confirmLabel="Cancelar asesoría" tone="danger" loading={cancel.isPending} onCancel={() => setDialog(null)} onConfirm={(reason, category) => cancel.mutate({ reason, category })} />
      <AttendanceQrModal requestId={qr} title={a ? `${a.topicName} · ${a.requester?.name ?? ''}` : undefined} onClose={() => setQr(null)} />
    </>
  )
}

/** Aprobar = asignar fecha, hora y (opcional) hora de fin, facilitador y enlace virtual. */
function ApproveModal({ appointment: a, open, onClose, onDone }: { appointment: Appointment; open: boolean; onClose: () => void; onDone: () => void }) {
  const [date, setDate] = useState(a.desiredDate)
  const [start, setStart] = useState(a.desiredTime)
  const [end, setEnd] = useState('')
  const [facilitatorId, setFacilitatorId] = useState('')
  const [link, setLink] = useState('')
  const [reason, setReason] = useState('')
  const [touched, setTouched] = useState(false)
  useEffect(() => {
    if (!open) return
    setDate(a.desiredDate >= today() ? a.desiredDate : '')
    setStart(a.desiredTime)
    setEnd('')
    setFacilitatorId('')
    setLink('')
    setReason('')
    setTouched(false)
  }, [open, a.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // El backend solo acepta como facilitador a un usuario con ese rol (o quien gestiona asesorías).
  const facilitators = useQuery({ queryKey: [...qk.users, 'facilitador'], queryFn: () => services.users.list({ role: 'facilitador' }), enabled: open })
  const times = advisoryRequestTimes(date ? parseISO(date).getDay() : undefined)
  const errors = {
    date: !date ? 'Elige la fecha.' : date < today() ? 'La fecha debe ser futura.' : undefined,
    start: !start ? 'Elige la hora de inicio.' : undefined,
    end: end && end <= start ? 'La hora de fin debe ser posterior a la de inicio.' : undefined,
    link: a.modality === 'Virtual' && !/^https?:\/\/\S+$/.test(link.trim()) ? 'Escribe el enlace de la sesión (https://…): es obligatorio en las asesorías virtuales.' : undefined,
  }
  const invalid = Object.values(errors).some(Boolean)
  const approve = useAction(() => services.advisory.approve(a.id, { date, start, end: end || undefined, facilitatorId: facilitatorId || undefined, virtualLink: link, reason }), {
    success: 'Asesoría aprobada. Se avisó al solicitante.',
    invalidate: ['advisoryInbox', 'appointments', 'agenda', 'requests'],
    onSuccess: onDone,
  })
  const show = (k: keyof typeof errors) => (touched ? errors[k] : undefined)

  return (
    <Modal
      open={open}
      size="lg"
      title="Aprobar y asignar fecha"
      description={`${a.requester?.name ?? ''} · ${a.topicName} · deseada ${fmtShort(a.desiredDate)}, ${fmtTime(a.desiredTime)}`}
      onClose={onClose}
      footer={<><Button variant="ghost" onClick={onClose}>Volver</Button><Button icon="check" loading={approve.isPending} onClick={() => (invalid ? setTouched(true) : approve.mutate(undefined))}>Aprobar</Button></>}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <FormField label="Fecha" required error={show('date')}>{(p) => <Input {...p} type="date" min={today()} value={date} onChange={(e) => setDate(e.target.value)} invalid={p['aria-invalid']} />}</FormField>
        <FormField label="Hora de inicio" required error={show('start')}>
          {(p) => (
            <Select {...p} value={start} onChange={(e) => setStart(e.target.value)} invalid={p['aria-invalid']}>
              <option value="">Selecciona…</option>
              {[...new Set([...times, ...(start ? [start] : [])])].sort().map((t) => <option key={t} value={t}>{fmtTime(t)}</option>)}
            </Select>
          )}
        </FormField>
        <FormField label="Hora de fin" error={show('end')} hint="Vacía = la duración por defecto.">{(p) => <Input {...p} type="time" step={900} value={end} onChange={(e) => setEnd(e.target.value)} invalid={p['aria-invalid']} />}</FormField>
        <FormField label="Quién la atiende" className="sm:col-span-3" hint="Si no eliges a nadie, la atiendes tú.">
          {(p) => (
            <Select {...p} value={facilitatorId} onChange={(e) => setFacilitatorId(e.target.value)}>
              <option value="">Yo (quien aprueba)</option>
              {(facilitators.data ?? []).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </Select>
          )}
        </FormField>
        {a.modality === 'Virtual' && (
          <FormField label="Enlace de la sesión virtual" required error={show('link')} className="sm:col-span-3">
            {(p) => <Input {...p} type="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://meet.google.com/…" invalid={p['aria-invalid']} />}
          </FormField>
        )}
        <FormField label="Nota para el solicitante (opcional)" className="sm:col-span-3">{(p) => <Textarea {...p} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />}</FormField>
      </div>
      <p className="mt-3 flex gap-2 rounded-xl bg-tint p-3 text-xs text-ink-soft"><Icon name="info" size={16} className="shrink-0 text-brand-700" /> La fecha debe ser un día hábil dentro del horario de atención, y quien la atiende no puede tener otra asesoría aprobada a esa hora; si algo no cumple, el sistema te dirá qué ajustar.</p>
    </Modal>
  )
}

type Draft = Partial<AdvisoryTopic> & { name: string }

/** Temas de asesoría (activos e inactivos); el servidor pagina de a 10 y busca por nombre. */
function TopicList() {
  const [text, setText] = useState('')
  const [draft, setDraft] = useState<Draft | null>(null)
  const [touched, setTouched] = useState(false)
  const pg = useServerPage('topics', (q) => services.advisory.listTopicsPage(q), text)
  const save = useAction((d: Draft) => services.advisory.saveTopic(d), { success: 'Tema de asesoría guardado.', invalidate: ['topics'], onSuccess: () => setDraft(null) })
  const nameError = draft && !draft.name.trim() ? 'El tema es obligatorio.' : undefined
  const open = (d: Draft) => { setTouched(false); setDraft(d) }

  return (
    <Card padded={false} className="p-2 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-3 px-2 pt-2">
        <div>
          <h2 className="text-lg font-bold">Temas de asesoría</h2>
          <p className="text-sm text-ink-soft">Los temas activos son los que la comunidad puede solicitar.</p>
        </div>
        <Button icon="plus" onClick={() => open({ name: '', description: '', active: true })}>Nuevo tema</Button>
      </div>
      <ListToolbar search={text} onSearch={setText} placeholder="Buscar por nombre del tema…" />
      <QueryBoundary query={pg.query}>{() => !pg.rows.length ? (
        <EmptyState icon="headset" title="Sin temas" description={text.trim() ? 'Ningún tema coincide con la búsqueda.' : 'Crea el primer tema con «Nuevo tema».'} />
      ) : (
        <>
          <DataTable
            caption="Temas de asesoría"
            rows={pg.rows}
            rowKey={(t) => t.id}
            columns={[
              { header: 'Tema', cell: (t) => <><p className="font-semibold">{t.name}</p><p className="text-xs text-ink-soft">{t.description || 'Sin descripción'}</p></> },
              { header: 'Estado', cell: (t) => <StatusBadge status={t.active ? 'Activa' : 'Inactiva'} /> },
              { header: 'Acciones', hideLabelOnMobile: true, cell: (t) => <Button size="sm" variant="soft" icon="pencil" onClick={() => open(t)}>Editar</Button> },
            ]}
          />
          <Pagination page={pg.page} pages={pg.pages} total={pg.total} onChange={pg.setPage} />
        </>
      )}</QueryBoundary>

      <Modal open={!!draft} title={draft?.id ? 'Editar tema de asesoría' : 'Nuevo tema de asesoría'} onClose={() => setDraft(null)} footer={<><Button variant="ghost" onClick={() => setDraft(null)}>Cancelar</Button><Button icon="check" loading={save.isPending} onClick={() => (nameError ? setTouched(true) : draft && save.mutate({ ...draft, name: draft.name.trim() }))}>Guardar</Button></>}>
        {draft && (
          <div className="grid gap-4">
            <FormField label="Tema" required error={touched ? nameError : undefined}>{(p) => <Input {...p} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} invalid={p['aria-invalid']} />}</FormField>
            <FormField label="Descripción">{(p) => <Textarea {...p} rows={3} value={draft.description ?? ''} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />}</FormField>
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="size-4 accent-brand-700" checked={draft.active ?? true} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} /> Tema activo (se puede solicitar)</label>
          </div>
        )}
      </Modal>
    </Card>
  )
}
