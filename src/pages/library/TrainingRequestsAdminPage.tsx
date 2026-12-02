import { rejectCategories, cancelCategories } from '@/config/reasonCategories'
import { useState } from 'react'
import type { RequestStatus, TrainingRequest } from '@/types'
import type { TrainingDecision } from '@/services/contracts'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Segmented'
import { ListToolbar } from '@/components/ui/ListToolbar'
import { Pagination, usePagination } from '@/components/ui/Pagination'
import { DataTable } from '@/components/ui/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Modal } from '@/components/ui/Modal'
import { FormField, Input, Select, Textarea } from '@/components/ui/FormField'
import { RequestTimeline } from '@/components/domain/RequestTimeline'
import { AttendanceQrModal } from '@/components/domain/AttendanceQrModal'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { daysFromToday, fmtDateTime, fmtShort, fmtTime } from '@/utils/dates'

type DialogType = 'detalle' | 'rechazar' | 'fecha' | 'asignar' | 'realizada' | 'cancelar'
type Dialog = { type: DialogType; req: TrainingRequest } | null

const FILTERS: { value: RequestStatus; label: string }[] = [
  { value: 'Pendiente', label: 'Pendientes' },
  { value: 'En revisión', label: 'Fecha propuesta' },
  { value: 'Aprobada', label: 'Aprobadas' },
  { value: 'Completada', label: 'Finalizadas' },
  { value: 'Rechazada', label: 'Rechazadas' },
  { value: 'Cancelada', label: 'Canceladas' },
]

/** RF12 / HU-12: aprobar, rechazar, proponer otra fecha, asignar responsable y cerrar solicitudes de capacitación. */
export default function TrainingRequestsAdminPage() {
  const [filter, setFilter] = useState<RequestStatus | 'Todas'>('Todas')
  const [dialog, setDialog] = useState<Dialog>(null)
  /** `request_id` de la capacitación cuyo QR de asistencia se muestra (el radicado CP-<n> ya es ese número). */
  const [qr, setQr] = useState<{ id: number; title: string } | null>(null)
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [assigneeId, setAssigneeId] = useState('')
  const [result, setResult] = useState('')
  const [participants, setParticipants] = useState('')
  const [text, setText] = useState('')

  const query = useQuery({ queryKey: qk.trainingRequests, queryFn: () => services.training.listRequests() })
  const detailId = dialog?.type === 'detalle' ? dialog.req.id : undefined
  const detail = useQuery({ queryKey: qk.trainingRequest(detailId), queryFn: () => services.training.getRequest(detailId!), enabled: !!detailId })
  // Responsables posibles: personal con el área de capacitaciones (en el backend, permiso trainings.manage_requests).
  const responsibles = useQuery({ queryKey: [...qk.users, 'trainingResponsibles'], queryFn: () => services.training.listResponsibles(), enabled: dialog?.type === 'asignar' })
  const staff = responsibles.data ?? []

  const decide = useAction((v: { id: string; d: TrainingDecision }) => services.training.decide(v.id, v.d), {
    success: 'Solicitud actualizada. Se notificó al solicitante.',
    invalidate: ['trainingRequests', 'requests', 'stats'],
    onSuccess: (req) => setDialog({ type: 'detalle', req }),
  })
  const run = (req: TrainingRequest, d: TrainingDecision) => decide.mutate({ id: req.id, d })
  const back = () => setDialog((d) => (d ? { type: 'detalle', req: d.req } : null))
  const req = dialog ? ((detail.data?.id === dialog.req.id ? detail.data : null) ?? dialog.req) : null
  const st = req?.status

  return (
    <>
      <PageHeader title="Solicitudes de capacitación" description="Revisa, aprueba o rechaza solicitudes, propone nuevas fechas, asigna responsables y registra la realización." />
      <Card padded={false} className="p-2 sm:p-4">
        <QueryBoundary query={query}>
          {(all) => <TrainingList all={all} filter={filter} setFilter={setFilter} text={text} setText={setText} onOpen={(r) => setDialog({ type: 'detalle', req: r })} />}
        </QueryBoundary>
      </Card>

      <Modal
        open={dialog?.type === 'detalle'}
        size="lg"
        title={req ? `Solicitud #${req.id}` : ''}
        description={req ? `${req.requesterName} · ${req.lineName}` : undefined}
        onClose={() => setDialog(null)}
        footer={req ? (
          <>
            <Button variant="ghost" onClick={() => setDialog(null)}>Cerrar</Button>
            {st === 'Pendiente' && <Button icon="check" loading={decide.isPending} onClick={() => run(req, { action: 'aprobar' })}>Aprobar</Button>}
            {(st === 'Pendiente' || st === 'En revisión') && <Button variant="dangerSoft" onClick={() => setDialog({ type: 'rechazar', req })}>Rechazar</Button>}
            {st === 'Pendiente' && <Button variant="soft" onClick={() => { setDate(req.date > daysFromToday(0) ? req.date : daysFromToday(1)); setTime(req.time); setDialog({ type: 'fecha', req }) }}>Proponer fecha</Button>}
            {(st === 'Pendiente' || st === 'Aprobada') && <Button variant="soft" onClick={() => { setAssigneeId(req.assigneeId ?? ''); setDialog({ type: 'asignar', req }) }}>{req.assignee ? 'Cambiar responsable' : 'Asignar responsable'}</Button>}
            {(st === 'Aprobada' || st === 'Completada') && <Button variant="soft" icon="qr-code" onClick={() => { setDialog(null); setQr({ id: Number(req.id.replace(/\D+/g, '')), title: `${req.lineName} · ${req.requesterName}` }) }}>QR de asistencia</Button>}
            {st === 'Aprobada' && <Button variant="outline" onClick={() => { setResult(''); setParticipants(String(req.participants)); setDialog({ type: 'realizada', req }) }}>Registrar resultado</Button>}
            {(st === 'Pendiente' || st === 'En revisión' || st === 'Aprobada') && <Button variant="ghost" onClick={() => setDialog({ type: 'cancelar', req })}>Cancelar solicitud</Button>}
          </>
        ) : undefined}
      >
        {req && (
          <div className="space-y-4 text-sm">
            <StatusBadge status={req.statusLabel ?? req.status} />
            <dl className="grid gap-3 sm:grid-cols-2">
              {[
                ['Solicitante', req.requesterEmail ? `${req.requesterName} · ${req.requesterEmail}` : req.requesterName],
                ['Línea de formación', req.lineName],
                ['Modalidad', req.modality],
                ['Fecha solicitada', `${fmtShort(req.date)} · ${fmtTime(req.time)}`],
                ['Grupo o asignatura', req.group || '—'],
                ['Participantes estimados', String(req.participants)],
                ['Responsable', req.assignee ?? 'Sin asignar'],
                ...(req.proposedDate ? [['Nueva fecha propuesta', `${fmtShort(req.proposedDate)}${req.proposedTime ? ` · ${fmtTime(req.proposedTime)}` : ''}`]] : []),
                ...(req.actualParticipants !== undefined ? [['Participantes reales', String(req.actualParticipants)]] : []),
                ...(req.createdAt ? [['Radicada', fmtDateTime(req.createdAt)]] : []),
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-tint p-3"><dt className="text-[11px] font-bold uppercase text-ink-soft">{k}</dt><dd className="font-semibold">{v}</dd></div>
              ))}
            </dl>
            {req.objective && <div className="rounded-xl border border-line p-3"><p className="text-[11px] font-bold uppercase text-ink-soft">Objetivo</p><p>{req.objective}</p></div>}
            {(req.decisionReason || req.result) && <div className="rounded-xl border border-line p-3"><p className="text-[11px] font-bold uppercase text-ink-soft">{req.result ? 'Resultado' : 'Motivo'}</p><p>{req.result ?? req.decisionReason}</p></div>}
            {req.history && req.history.length > 0 && (
              <div>
                <p className="mb-2 text-[11px] font-bold uppercase text-ink-soft">Historial</p>
                <RequestTimeline history={req.history} />
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog open={dialog?.type === 'rechazar'} title="Rechazar solicitud" message="El motivo se enviará al solicitante." categories={rejectCategories} reasonLabel="Motivo del rechazo" confirmLabel="Rechazar" tone="danger" loading={decide.isPending} onCancel={back} onConfirm={(reason, category) => dialog && run(dialog.req, { action: 'rechazar', reason, category })} />
      <ConfirmDialog open={dialog?.type === 'cancelar'} title="Cancelar solicitud" message="La solicitud quedará cancelada y se avisará al solicitante." categories={cancelCategories} reasonLabel="Motivo de la cancelación" confirmLabel="Cancelar solicitud" tone="danger" loading={decide.isPending} onCancel={back} onConfirm={(reason, category) => dialog && run(dialog.req, { action: 'cancelar', reason, category })} />

      <Modal open={dialog?.type === 'fecha'} title="Proponer otra fecha" description="El solicitante debe aceptarla desde Mis solicitudes; mientras tanto conserva su fecha original." onClose={back} footer={<><Button variant="ghost" onClick={back}>Volver</Button><Button disabled={!date || !time} loading={decide.isPending} onClick={() => dialog && run(dialog.req, { action: 'proponer-fecha', date, time })}>Proponer</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Nueva fecha" required hint="Debe ser un día hábil.">{(p) => <Input {...p} type="date" min={daysFromToday(1)} value={date} onChange={(e) => setDate(e.target.value)} />}</FormField>
          <FormField label="Hora" required hint="Dentro del horario de atención.">{(p) => <Input {...p} type="time" value={time} onChange={(e) => setTime(e.target.value)} />}</FormField>
        </div>
      </Modal>

      <Modal open={dialog?.type === 'asignar'} title="Asignar responsable" onClose={back} footer={<><Button variant="ghost" onClick={back}>Volver</Button><Button disabled={!assigneeId} loading={decide.isPending} onClick={() => dialog && run(dialog.req, { action: 'asignar', assigneeId })}>Asignar</Button></>}>
        <FormField label="Responsable" required hint="Personal con el área de capacitaciones.">
          {(p) => (
            <Select {...p} value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
              <option value="">Selecciona…</option>
              {staff.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </Select>
          )}
        </FormField>
      </Modal>

      <Modal
        open={dialog?.type === 'realizada'}
        title="Registrar resultado y cerrar"
        description={req && !req.assignee ? 'Primero asigna un responsable: el cierre lo exige.' : 'La solicitud quedará Finalizada y se notificará al solicitante.'}
        onClose={back}
        footer={<><Button variant="ghost" onClick={back}>Volver</Button><Button disabled={result.trim().length < 3 || participants === ''} loading={decide.isPending} onClick={() => dialog && run(dialog.req, { action: 'realizada', result: result.trim(), participants: Number(participants) })}>Cerrar solicitud</Button></>}
      >
        <div className="grid gap-4">
          <FormField label="Participantes reales" required>{(p) => <Input {...p} type="number" min={0} value={participants} onChange={(e) => setParticipants(e.target.value)} />}</FormField>
          <FormField label="Resultado" required hint="Temas vistos, observaciones, compromisos…">{(p) => <Textarea {...p} value={result} onChange={(e) => setResult(e.target.value)} />}</FormField>
        </div>
      </Modal>
      <AttendanceQrModal requestId={qr?.id ?? null} title={qr?.title} onClose={() => setQr(null)} />
    </>
  )
}

interface ListProps {
  all: TrainingRequest[]
  filter: RequestStatus | 'Todas'
  setFilter: (f: RequestStatus | 'Todas') => void
  text: string
  setText: (t: string) => void
  onOpen: (r: TrainingRequest) => void
}

/** Búsqueda arriba, filtros debajo (centrados), tabla sin columna de acciones y paginación de 10. */
function TrainingList({ all, filter, setFilter, text, setText, onOpen }: ListProps) {
  const q = text.trim().toLowerCase()
  const count = (st: RequestStatus) => all.filter((r) => r.status === st).length
  const rows = all.filter((r) => (filter === 'Todas' || r.status === filter) && (!q || `${r.id} ${r.requesterName} ${r.lineName} ${r.group} ${r.assignee ?? ''}`.toLowerCase().includes(q)))
  const pg = usePagination(rows, `${filter}|${q}`)

  return (
    <>
      <ListToolbar search={text} onSearch={setText} placeholder="Buscar por radicado, solicitante, línea o responsable…">
        <Segmented label="Filtrar por estado" value={filter} onChange={setFilter} className="sm:justify-center" options={[{ value: 'Todas', label: 'Todas', count: all.length }, ...FILTERS.map((f) => ({ value: f.value, label: f.label, count: count(f.value) }))]} />
      </ListToolbar>
      {!rows.length ? (
        <EmptyState icon="graduation-cap" title="Sin solicitudes" description={all.length ? 'No hay solicitudes con ese estado o búsqueda.' : 'Aún no se han recibido solicitudes de capacitación.'} />
      ) : (
        <>
          <DataTable
            caption="Solicitudes de capacitación"
            rows={pg.slice}
            rowKey={(r) => r.id}
            onRowClick={onOpen}
            columns={[
              { header: 'Solicitante', cell: (r) => <><p className="font-semibold">{r.requesterName}</p><p className="font-mono text-xs text-ink-soft">#{r.id}</p></> },
              { header: 'Línea', cell: (r) => <><p>{r.lineName}</p><p className="text-xs text-ink-soft">{[r.modality, r.group].filter(Boolean).join(' · ')}</p></> },
              { header: 'Fecha', cell: (r) => <><p>{fmtShort(r.date)} · {fmtTime(r.time)}</p>{r.proposedDate && <p className="text-xs text-amber-700">Propuesta: {fmtShort(r.proposedDate)}</p>}</> },
              { header: 'Part.', cell: (r) => r.participants },
              { header: 'Responsable', cell: (r) => r.assignee ?? <span className="text-ink-soft">Sin asignar</span> },
              { header: 'Estado', cell: (r) => <StatusBadge status={r.statusLabel ?? r.status} /> },
            ]}
          />
          <Pagination page={pg.page} pages={pg.pages} total={pg.total} onChange={pg.setPage} />
        </>
      )}
    </>
  )
}
