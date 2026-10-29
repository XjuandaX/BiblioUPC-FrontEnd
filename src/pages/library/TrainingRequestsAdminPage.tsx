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
import { FormField, Input, Select } from '@/components/ui/FormField'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { daysFromToday, fmtShort, fmtTime } from '@/utils/dates'

type Dialog = { type: 'detalle' | 'rechazar' | 'fecha' | 'asignar' | 'realizada'; req: TrainingRequest } | null
const open = (s: RequestStatus) => ['Pendiente', 'En revisión', 'Aprobada'].includes(s)

/** RF12: revisión y cierre de solicitudes de capacitación. */
export default function TrainingRequestsAdminPage() {
  const [filter, setFilter] = useState<RequestStatus | 'Todas'>('Todas')
  const [dialog, setDialog] = useState<Dialog>(null)
  const [value, setValue] = useState('')
  const [text, setText] = useState('')

  const query = useQuery({ queryKey: qk.trainingRequests, queryFn: () => services.training.listRequests() })
  const users = useQuery({ queryKey: qk.users, queryFn: () => services.users.list() })
  const facilitators = users.data?.filter((u) => u.role === 'facilitador' && u.active) ?? []

  const decide = useAction((v: { id: string; d: TrainingDecision }) => services.training.decide(v.id, v.d), {
    success: 'Solicitud actualizada.',
    invalidate: ['trainingRequests', 'requests'],
    onSuccess: () => { setDialog(null); setValue('') },
  })
  const run = (req: TrainingRequest, d: TrainingDecision) => decide.mutate({ id: req.id, d })
  const close = () => { setDialog(null); setValue('') }

  return (
    <>
      <PageHeader title="Solicitudes de capacitación" description="Revisa, aprueba o rechaza solicitudes, propone nuevas fechas, asigna responsables y registra la realización." />
      <Card padded={false} className="p-2 sm:p-4">
        <QueryBoundary query={query}>
          {(all) => <TrainingList all={all} filter={filter} setFilter={setFilter} text={text} setText={setText} onOpen={(req) => setDialog({ type: 'detalle', req })} />}
        </QueryBoundary>
      </Card>

      <Modal
        open={dialog?.type === 'detalle'}
        size="lg"
        title={dialog ? `Solicitud #${dialog.req.id}` : ''}
        description={dialog ? `${dialog.req.requesterName} · ${dialog.req.lineName}` : undefined}
        onClose={close}
        footer={dialog ? (
          <>
            <Button variant="ghost" onClick={close}>Cerrar</Button>
            {['Pendiente', 'En revisión'].includes(dialog.req.status) && <Button icon="check" loading={decide.isPending} onClick={() => run(dialog.req, { action: 'aprobar' })}>Aprobar</Button>}
            {['Pendiente', 'En revisión'].includes(dialog.req.status) && <Button variant="dangerSoft" onClick={() => setDialog({ type: 'rechazar', req: dialog.req })}>Rechazar</Button>}
            {['Pendiente', 'En revisión'].includes(dialog.req.status) && <Button variant="soft" onClick={() => { setValue(daysFromToday(7)); setDialog({ type: 'fecha', req: dialog.req }) }}>Proponer fecha</Button>}
            {open(dialog.req.status) && <Button variant="soft" onClick={() => { setValue(dialog.req.assignee ?? ''); setDialog({ type: 'asignar', req: dialog.req }) }}>{dialog.req.assignee ? 'Cambiar responsable' : 'Asignar responsable'}</Button>}
            {dialog.req.status === 'Aprobada' && <Button variant="outline" onClick={() => setDialog({ type: 'realizada', req: dialog.req })}>Marcar realizada</Button>}
          </>
        ) : undefined}
      >
        {dialog && (
          <div className="space-y-4 text-sm">
            <StatusBadge status={dialog.req.status} />
            <dl className="grid gap-3 sm:grid-cols-2">
              {[
                ['Solicitante', dialog.req.requesterName],
                ['Línea de formación', dialog.req.lineName],
                ['Modalidad', dialog.req.modality],
                ['Fecha solicitada', `${fmtShort(dialog.req.date)} · ${fmtTime(dialog.req.time)}`],
                ['Grupo o asignatura', dialog.req.group],
                ['Participantes', String(dialog.req.participants)],
                ['Responsable', dialog.req.assignee ?? 'Sin asignar'],
                ...(dialog.req.proposedDate ? [['Nueva fecha propuesta', fmtShort(dialog.req.proposedDate)]] : []),
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-tint p-3"><dt className="text-[11px] font-bold uppercase text-ink-soft">{k}</dt><dd className="font-semibold">{v}</dd></div>
              ))}
            </dl>
            <div className="rounded-xl border border-line p-3"><p className="text-[11px] font-bold uppercase text-ink-soft">Objetivo</p><p>{dialog.req.objective}</p></div>
            {(dialog.req.decisionReason || dialog.req.result) && <div className="rounded-xl border border-line p-3"><p className="text-[11px] font-bold uppercase text-ink-soft">{dialog.req.result ? 'Resultado' : 'Motivo de la decisión'}</p><p>{dialog.req.result ?? dialog.req.decisionReason}</p></div>}
          </div>
        )}
      </Modal>

      <ConfirmDialog open={dialog?.type === 'rechazar'} title="Rechazar solicitud" message="El motivo se enviará al solicitante." reasonLabel="Motivo del rechazo" confirmLabel="Rechazar" tone="danger" loading={decide.isPending} onCancel={close} onConfirm={(reason) => dialog && run(dialog.req, { action: 'rechazar', reason })} />
      <ConfirmDialog open={dialog?.type === 'realizada'} title="Registrar realización" message="Registra los resultados básicos de la atención." reasonLabel="Resultado (asistentes, observaciones…)" confirmLabel="Marcar realizada" loading={decide.isPending} onCancel={close} onConfirm={(result) => dialog && run(dialog.req, { action: 'realizada', result })} />

      <Modal open={dialog?.type === 'fecha'} title="Proponer nueva fecha" onClose={close} footer={<><Button variant="ghost" onClick={close}>Volver</Button><Button disabled={!value} loading={decide.isPending} onClick={() => dialog && run(dialog.req, { action: 'proponer-fecha', date: value })}>Proponer</Button></>}>
        <FormField label="Nueva fecha" required>{(p) => <Input {...p} type="date" min={daysFromToday(1)} value={value} onChange={(e) => setValue(e.target.value)} />}</FormField>
      </Modal>
      <Modal open={dialog?.type === 'asignar'} title="Asignar responsable" onClose={close} footer={<><Button variant="ghost" onClick={close}>Volver</Button><Button disabled={!value} loading={decide.isPending} onClick={() => dialog && run(dialog.req, { action: 'asignar', assignee: value })}>Asignar</Button></>}>
        <FormField label="Responsable" required>
          {(p) => (
            <Select {...p} value={value} onChange={(e) => setValue(e.target.value)}>
              <option value="">Selecciona…</option>
              {facilitators.map((f) => <option key={f.id}>{f.name}</option>)}
            </Select>
          )}
        </FormField>
      </Modal>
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
      <ListToolbar search={text} onSearch={setText} placeholder="Buscar por radicado, solicitante, línea, grupo o responsable…">
        <Segmented label="Filtrar por estado" value={filter} onChange={setFilter} className="justify-center" options={[{ value: 'Todas', label: 'Todas', count: all.length }, ...((['Pendiente', 'En revisión', 'Aprobada', 'Rechazada', 'Completada'] as const).map((st) => ({ value: st, label: st, count: count(st) })))]} />
      </ListToolbar>
      {!rows.length ? (
        <EmptyState icon="graduation-cap" title="Sin solicitudes" description="No hay solicitudes con ese estado o búsqueda." />
      ) : (
        <>
          <DataTable
            caption="Solicitudes de capacitación"
            rows={pg.slice}
            rowKey={(r) => r.id}
            onRowClick={onOpen}
            columns={[
              { header: 'Solicitante', cell: (r) => <><p className="font-semibold">{r.requesterName}</p><p className="font-mono text-xs text-ink-soft">#{r.id}</p></> },
              { header: 'Línea', cell: (r) => <><p>{r.lineName}</p><p className="text-xs text-ink-soft">{r.modality} · {r.group}</p></> },
              { header: 'Fecha', cell: (r) => <><p>{fmtShort(r.proposedDate ?? r.date)} · {fmtTime(r.time)}</p>{r.proposedDate && <p className="text-xs text-amber-700">Nueva fecha propuesta</p>}</> },
              { header: 'Part.', cell: (r) => r.participants },
              { header: 'Responsable', cell: (r) => r.assignee ?? <span className="text-ink-soft">Sin asignar</span> },
              { header: 'Estado', cell: (r) => <StatusBadge status={r.status} /> },
            ]}
          />
          <Pagination page={pg.page} pages={pg.pages} total={pg.total} onChange={pg.setPage} />
        </>
      )}
    </>
  )
}
