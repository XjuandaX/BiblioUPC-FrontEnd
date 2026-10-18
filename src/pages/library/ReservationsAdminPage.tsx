import { useState } from 'react'
import type { Reservation, RequestStatus } from '@/types'
import type { ReservationDecision } from '@/services/contracts'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Segmented'
import { DataTable } from '@/components/ui/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Modal } from '@/components/ui/Modal'
import { FormField, Input, Select, Textarea } from '@/components/ui/FormField'
import { useAuth } from '@/context/AuthContext'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { spacePurposes } from '@/mocks/spaces'
import { fmt, fmtDateTime, fmtShort, fmtTime, today } from '@/utils/dates'

type Dialog = { type: 'rechazar' | 'cancelar' | 'modificar' | 'detalle'; res: Reservation } | null

/** RF19: gestión interna de reservas (crear en nombre de terceros, aprobar, rechazar, modificar, cancelar). */
export default function ReservationsAdminPage() {
  const { user } = useAuth()
  const by = user?.name ?? 'Personal de Biblioteca'
  const [filter, setFilter] = useState<RequestStatus | 'Todas'>('Pendiente')
  const [text, setText] = useState('')
  const [dialog, setDialog] = useState<Dialog>(null)
  const [creating, setCreating] = useState(false)
  const [edit, setEdit] = useState({ date: '', start: '', end: '', reason: '' })
  const [form, setForm] = useState({ onBehalfOf: '', spaceId: '', date: today(), start: '08:00', end: '10:00', purpose: spacePurposes[0], attendees: 2 })

  const query = useQuery({ queryKey: qk.reservations(), queryFn: () => services.spaces.listReservations() })
  const spaces = useQuery({ queryKey: qk.spaces, queryFn: () => services.spaces.list() })
  const users = useQuery({ queryKey: qk.users, queryFn: () => services.users.list() })

  const refresh = ['reservations', 'requests', 'week', 'month']
  const decide = useAction((v: { id: string; d: ReservationDecision }) => services.spaces.decide(v.id, v.d, by), { success: 'Reserva actualizada.', invalidate: refresh, onSuccess: () => setDialog(null) })
  const create = useAction(() => services.spaces.createReservation(user!.id, { spaceId: form.spaceId, date: form.date, start: form.start, end: form.end, purpose: form.purpose, attendees: Number(form.attendees), onBehalfOf: form.onBehalfOf }), {
    success: 'Reserva creada.',
    invalidate: refresh,
    onSuccess: () => setCreating(false),
  })
  const run = (res: Reservation, d: ReservationDecision) => decide.mutate({ id: res.id, d })

  return (
    <>
      <PageHeader title="Gestión de reservas" description="Crea reservas en nombre de terceros y revisa, aprueba, rechaza, modifica o cancela solicitudes." actions={<Button icon="plus" onClick={() => setCreating(true)}>Nueva reserva</Button>} />
      <Card padded={false} className="p-2 sm:p-4">
        <QueryBoundary query={query}>
          {(all) => {
            const q = text.trim().toLowerCase()
            const count = (s: RequestStatus) => all.filter((r) => r.status === s).length
            const rows = all.filter((r) => (filter === 'Todas' || r.status === filter) && (!q || `${r.id} ${r.requesterName} ${r.spaceName} ${r.purpose}`.toLowerCase().includes(q)))
            const toolbar = (
              <div className="mb-4 space-y-3 px-2 pt-2">
                <Segmented label="Filtrar por estado" value={filter} onChange={setFilter} options={[{ value: 'Todas', label: 'Todas', count: all.length }, ...((['Pendiente', 'Aprobada', 'Rechazada', 'Cancelada'] as const).map((s) => ({ value: s, label: s, count: count(s) })))]} />
                <label className="block"><span className="sr-only">Buscar reserva</span><Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Buscar por radicado, solicitante, espacio o propósito…" /></label>
              </div>
            )
            if (!rows.length) return <>{toolbar}<EmptyState icon="door-open" title="Sin reservas" description="No hay reservas con ese estado o búsqueda." /></>
            return (
              <>
              {toolbar}
              <DataTable
                caption="Reservas"
                rows={rows}
                rowKey={(r) => r.id}
                columns={[
                  { header: 'Solicitante', cell: (r) => <><p className="font-semibold">{r.requesterName}</p><p className="font-mono text-xs text-ink-soft">#{r.id}</p></> },
                  { header: 'Espacio', cell: (r) => <><p>{r.spaceName}</p><p className="text-xs text-ink-soft">{r.purpose} · {r.attendees} pers.</p></> },
                  { header: 'Fecha y hora', cell: (r) => `${fmtShort(r.date)} · ${fmtTime(r.start)} – ${fmtTime(r.end)}` },
                  { header: 'Estado', cell: (r) => <StatusBadge status={r.status} /> },
                  {
                    header: 'Acciones',
                    hideLabelOnMobile: true,
                    cell: (r) => (
                      <div className="flex flex-wrap gap-1.5">
                        {r.status === 'Pendiente' && <Button size="sm" icon="check" onClick={() => run(r, { action: 'aprobar' })}>Aprobar</Button>}
                        {r.status === 'Pendiente' && <Button size="sm" variant="dangerSoft" onClick={() => setDialog({ type: 'rechazar', res: r })}>Rechazar</Button>}
                        {['Pendiente', 'Aprobada'].includes(r.status) && <Button size="sm" variant="soft" onClick={() => { setEdit({ date: r.date, start: r.start, end: r.end, reason: '' }); setDialog({ type: 'modificar', res: r }) }}>Modificar</Button>}
                        {['Pendiente', 'Aprobada'].includes(r.status) && <Button size="sm" variant="dangerSoft" onClick={() => setDialog({ type: 'cancelar', res: r })}>Cancelar</Button>}
                        <Button size="sm" variant="ghost" icon="eye" onClick={() => setDialog({ type: 'detalle', res: r })}>Historial</Button>
                      </div>
                    ),
                  },
                ]}
              />
              </>
            )
          }}
        </QueryBoundary>
      </Card>

      <ConfirmDialog open={dialog?.type === 'rechazar'} title="Rechazar reserva" message="El motivo quedará registrado y se notificará al solicitante." reasonLabel="Motivo del rechazo" confirmLabel="Rechazar" tone="danger" loading={decide.isPending} onCancel={() => setDialog(null)} onConfirm={(reason) => dialog && run(dialog.res, { action: 'rechazar', reason })} />
      <ConfirmDialog open={dialog?.type === 'cancelar'} title="Cancelar reserva" message="La cancelación queda registrada en el historial." reasonLabel="Motivo de la cancelación" confirmLabel="Cancelar reserva" tone="danger" loading={decide.isPending} onCancel={() => setDialog(null)} onConfirm={(reason) => dialog && run(dialog.res, { action: 'cancelar', reason })} />

      <Modal open={dialog?.type === 'modificar'} title="Modificar reserva" description={dialog?.res.spaceName} onClose={() => setDialog(null)} footer={<><Button variant="ghost" onClick={() => setDialog(null)}>Volver</Button><Button loading={decide.isPending} disabled={edit.reason.trim().length < 5} onClick={() => dialog && run(dialog.res, { action: 'modificar', patch: { date: edit.date, start: edit.start, end: edit.end }, reason: edit.reason })}>Guardar</Button></>}>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Fecha">{(p) => <Input {...p} type="date" min={today()} value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} />}</FormField>
          <FormField label="Inicio">{(p) => <Input {...p} type="time" value={edit.start} onChange={(e) => setEdit({ ...edit, start: e.target.value })} />}</FormField>
          <FormField label="Fin">{(p) => <Input {...p} type="time" value={edit.end} onChange={(e) => setEdit({ ...edit, end: e.target.value })} />}</FormField>
          <FormField label="Motivo de la modificación" required className="sm:col-span-3">{(p) => <Textarea {...p} value={edit.reason} onChange={(e) => setEdit({ ...edit, reason: e.target.value })} />}</FormField>
        </div>
      </Modal>

      <Modal open={dialog?.type === 'detalle'} title={`Historial de ${dialog?.res.id ?? ''}`} description={dialog ? `${dialog.res.spaceName} · ${fmt(dialog.res.date, "d 'de' MMMM")}` : undefined} onClose={() => setDialog(null)}>
        <ol className="space-y-3 border-l-2 border-line pl-4">
          {dialog?.res.history.map((h, i) => (
            <li key={i} className="text-sm">
              <p className="font-bold">{h.action}</p>
              <p className="text-xs text-ink-soft">{h.by} · {fmtDateTime(h.at)}</p>
              {h.reason && <p className="mt-1 rounded-lg bg-tint p-2 text-ink-soft">Motivo: {h.reason}</p>}
            </li>
          ))}
        </ol>
      </Modal>

      <Modal open={creating} title="Nueva reserva (en nombre de un tercero)" onClose={() => setCreating(false)} size="lg" footer={<><Button variant="ghost" onClick={() => setCreating(false)}>Volver</Button><Button loading={create.isPending} disabled={!form.onBehalfOf || !form.spaceId} onClick={() => create.mutate(undefined)}>Crear reserva</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Solicitante" required>
            {(p) => <Select {...p} value={form.onBehalfOf} onChange={(e) => setForm({ ...form, onBehalfOf: e.target.value })}><option value="">Selecciona…</option>{users.data?.filter((u) => u.active).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</Select>}
          </FormField>
          <FormField label="Espacio" required>
            {(p) => <Select {...p} value={form.spaceId} onChange={(e) => setForm({ ...form, spaceId: e.target.value })}><option value="">Selecciona…</option>{spaces.data?.filter((s) => s.status === 'Activo').map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>}
          </FormField>
          <FormField label="Fecha">{(p) => <Input {...p} type="date" min={today()} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />}</FormField>
          <FormField label="Asistentes">{(p) => <Input {...p} type="number" min={1} value={form.attendees} onChange={(e) => setForm({ ...form, attendees: Number(e.target.value) })} />}</FormField>
          <FormField label="Inicio">{(p) => <Input {...p} type="time" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} />}</FormField>
          <FormField label="Fin">{(p) => <Input {...p} type="time" value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} />}</FormField>
          <FormField label="Propósito" className="sm:col-span-2">{(p) => <Select {...p} value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })}>{spacePurposes.map((x) => <option key={x}>{x}</option>)}</Select>}</FormField>
        </div>
      </Modal>
    </>
  )
}
