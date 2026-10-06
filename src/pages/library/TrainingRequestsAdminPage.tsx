import { useState } from 'react'
import type { RequestStatus, TrainingRequest } from '@/types'
import type { TrainingDecision } from '@/services/contracts'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Segmented'
import { DataTable } from '@/components/ui/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Modal } from '@/components/ui/Modal'
import { FormField, Input, Select } from '@/components/ui/FormField'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { daysFromToday, fmtShort, fmtTime } from '@/utils/dates'

type Dialog = { type: 'rechazar' | 'fecha' | 'asignar' | 'realizada'; req: TrainingRequest } | null
const open = (s: RequestStatus) => ['Pendiente', 'En revisión', 'Aprobada'].includes(s)

/** RF12: revisión y cierre de solicitudes de capacitación. */
export default function TrainingRequestsAdminPage() {
  const [filter, setFilter] = useState<RequestStatus | 'Todas'>('Todas')
  const [dialog, setDialog] = useState<Dialog>(null)
  const [value, setValue] = useState('')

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
        <div className="mb-4 px-2 pt-2">
          <Segmented label="Filtrar por estado" value={filter} onChange={setFilter} options={(['Todas', 'Pendiente', 'En revisión', 'Aprobada', 'Rechazada', 'Completada'] as const).map((s) => ({ value: s, label: s }))} />
        </div>
        <QueryBoundary query={query}>
          {(all) => {
            const rows = all.filter((r) => filter === 'Todas' || r.status === filter)
            if (!rows.length) return <EmptyState icon="graduation-cap" title="Sin solicitudes" description="No hay solicitudes con ese estado." />
            return (
              <DataTable
                caption="Solicitudes de capacitación"
                rows={rows}
                rowKey={(r) => r.id}
                columns={[
                  { header: 'Solicitante', cell: (r) => <><p className="font-semibold">{r.requesterName}</p><p className="font-mono text-xs text-ink-soft">#{r.id}</p></> },
                  { header: 'Línea', cell: (r) => <><p>{r.lineName}</p><p className="text-xs text-ink-soft">{r.modality} · {r.group}</p></> },
                  { header: 'Fecha', cell: (r) => <><p>{fmtShort(r.proposedDate ?? r.date)} · {fmtTime(r.time)}</p>{r.proposedDate && <p className="text-xs text-amber-700">Nueva fecha propuesta</p>}</> },
                  { header: 'Part.', cell: (r) => r.participants },
                  { header: 'Responsable', cell: (r) => r.assignee ?? <span className="text-ink-soft">Sin asignar</span> },
                  { header: 'Estado', cell: (r) => <StatusBadge status={r.status} /> },
                  {
                    header: 'Acciones',
                    hideLabelOnMobile: true,
                    cell: (r) => open(r.status) ? (
                      <div className="flex flex-wrap gap-1.5">
                        {['Pendiente', 'En revisión'].includes(r.status) && <Button size="sm" icon="check" onClick={() => run(r, { action: 'aprobar' })}>Aprobar</Button>}
                        {['Pendiente', 'En revisión'].includes(r.status) && <Button size="sm" variant="dangerSoft" onClick={() => setDialog({ type: 'rechazar', req: r })}>Rechazar</Button>}
                        {['Pendiente', 'En revisión'].includes(r.status) && <Button size="sm" variant="soft" onClick={() => { setValue(daysFromToday(7)); setDialog({ type: 'fecha', req: r }) }}>Proponer fecha</Button>}
                        <Button size="sm" variant="soft" onClick={() => { setValue(r.assignee ?? ''); setDialog({ type: 'asignar', req: r }) }}>Asignar</Button>
                        {r.status === 'Aprobada' && <Button size="sm" variant="outline" onClick={() => setDialog({ type: 'realizada', req: r })}>Marcar realizada</Button>}
                      </div>
                    ) : <span className="text-xs text-ink-soft">{r.decisionReason ?? r.result ?? '—'}</span>,
                  },
                ]}
              />
            )
          }}
        </QueryBoundary>
      </Card>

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
