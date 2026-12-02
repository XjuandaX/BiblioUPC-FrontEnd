import { rejectCategories, cancelCategories } from '@/config/reasonCategories'
import { PersonPicker } from '@/components/domain/PersonPicker'
import { useState } from 'react'
import type { Reservation, RequestStatus } from '@/types'
import type { ReservationDecision } from '@/services/contracts'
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
import { useAuth } from '@/context/AuthContext'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { spacePurposes } from '@/config/spacePurposes'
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
  const spaces = useQuery({ queryKey: qk.spaces, queryFn: () => services.spaces.list(), select: (list) => list.filter((s) => s.status === 'Activo') })
  const selectedSpace = spaces.data?.find((s) => s.id === form.spaceId)
  // HU-19: el historial completo se pide al abrir el detalle; mientras llega (o si falla) se muestra el de la lista.
  const detailId = dialog?.type === 'detalle' ? dialog.res.id : ''
  const detail = useQuery({ queryKey: ['reservations', 'detail', detailId], queryFn: () => services.spaces.getReservation(detailId), enabled: !!detailId })
  const history = (detail.data?.id === detailId ? detail.data.history : undefined) ?? dialog?.res.history ?? []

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
      <PageHeader title="Gestión de reservas" description="Crea reservas en nombre de terceros y revisa, aprueba, rechaza, modifica o cancela solicitudes." actions={<Button icon="plus" onClick={() => { setForm({ ...form, onBehalfOf: '' }); setCreating(true) }}>Nueva reserva</Button>} />
      <Card padded={false} className="p-2 sm:p-4">
        <QueryBoundary query={query}>
          {(all) => (
            <ReservationList
              all={all}
              filter={filter}
              setFilter={setFilter}
              text={text}
              setText={setText}
              onOpen={(r) => setDialog({ type: 'detalle', res: r })}
            />
          )}
        </QueryBoundary>
      </Card>

      <ConfirmDialog open={dialog?.type === 'rechazar'} title="Rechazar reserva" message="El motivo quedará registrado y se notificará al solicitante." categories={rejectCategories} reasonLabel="Motivo del rechazo" confirmLabel="Rechazar" tone="danger" loading={decide.isPending} onCancel={() => setDialog(null)} onConfirm={(reason, category) => dialog && run(dialog.res, { action: 'rechazar', reason, category })} />
      <ConfirmDialog open={dialog?.type === 'cancelar'} title="Cancelar reserva" message="La cancelación queda registrada en el historial." categories={cancelCategories} reasonLabel="Motivo de la cancelación" confirmLabel="Cancelar reserva" tone="danger" loading={decide.isPending} onCancel={() => setDialog(null)} onConfirm={(reason, category) => dialog && run(dialog.res, { action: 'cancelar', reason, category })} />

      <Modal open={dialog?.type === 'modificar'} title="Modificar reserva" description={dialog?.res.spaceName} onClose={() => setDialog(null)} footer={<><Button variant="ghost" onClick={() => setDialog(null)}>Volver</Button><Button loading={decide.isPending} disabled={edit.reason.trim().length < 5} onClick={() => dialog && run(dialog.res, { action: 'modificar', patch: { date: edit.date, start: edit.start, end: edit.end }, reason: edit.reason })}>Guardar</Button></>}>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Fecha">{(p) => <Input {...p} type="date" min={today()} value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} />}</FormField>
          <FormField label="Inicio">{(p) => <Input {...p} type="time" value={edit.start} onChange={(e) => setEdit({ ...edit, start: e.target.value })} />}</FormField>
          <FormField label="Fin">{(p) => <Input {...p} type="time" value={edit.end} onChange={(e) => setEdit({ ...edit, end: e.target.value })} />}</FormField>
          <FormField label="Motivo de la modificación" required className="sm:col-span-3">{(p) => <Textarea {...p} value={edit.reason} onChange={(e) => setEdit({ ...edit, reason: e.target.value })} />}</FormField>
        </div>
      </Modal>

      <Modal
        open={dialog?.type === 'detalle'}
        size="lg"
        title={dialog ? `Reserva #${dialog.res.id}` : ''}
        description={dialog ? `${dialog.res.spaceName} · ${fmt(dialog.res.date, "d 'de' MMMM")} · ${fmtTime(dialog.res.start)} – ${fmtTime(dialog.res.end)}` : undefined}
        onClose={() => setDialog(null)}
        footer={dialog ? <>
          <Button variant="ghost" onClick={() => setDialog(null)}>Cerrar</Button>
          {dialog.res.status === 'Pendiente' && <Button icon="check" loading={decide.isPending} onClick={() => run(dialog.res, { action: 'aprobar' })}>Aprobar</Button>}
          {dialog.res.status === 'Pendiente' && <Button variant="dangerSoft" onClick={() => setDialog({ type: 'rechazar', res: dialog.res })}>Rechazar</Button>}
          {['Pendiente', 'Aprobada'].includes(dialog.res.status) && <Button variant="soft" onClick={() => { setEdit({ date: dialog.res.date, start: dialog.res.start, end: dialog.res.end, reason: '' }); setDialog({ type: 'modificar', res: dialog.res }) }}>Modificar</Button>}
          {['Pendiente', 'Aprobada'].includes(dialog.res.status) && <Button variant="dangerSoft" onClick={() => setDialog({ type: 'cancelar', res: dialog.res })}>Cancelar reserva</Button>}
        </> : undefined}
      >
        {dialog && (
          <div className="space-y-4 text-sm">
            <StatusBadge status={dialog.res.statusLabel ?? dialog.res.status} />
            <dl className="grid gap-3 sm:grid-cols-2">
              {[
                ['Solicitante', dialog.res.requesterName],
                ['Espacio', dialog.res.spaceName],
                ['Propósito', dialog.res.purpose],
                ['Asistentes', String(dialog.res.attendees)],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-tint p-3"><dt className="text-[11px] font-bold uppercase text-ink-soft">{k}</dt><dd className="font-semibold">{v}</dd></div>
              ))}
            </dl>
            <div>
              <p className="mb-2 text-[11px] font-bold uppercase text-ink-soft">Historial</p>
              {detail.isFetching && !detail.data && <p className="mb-2 text-xs text-ink-soft">Cargando el historial completo…</p>}
              {detail.isError && <p className="mb-2 text-xs text-amber-800">No se pudo cargar el historial completo; se muestra el registro de creación.</p>}
              <ol className="space-y-3 border-l-2 border-line pl-4">
                {history.map((h, i) => (
                  <li key={i}>
                    <p className="font-bold">{h.action}</p>
                    <p className="text-xs text-ink-soft">{h.by} · {fmtDateTime(h.at)}</p>
                    {h.reason && <p className="mt-1 rounded-lg bg-tint p-2 text-ink-soft">Motivo: {h.reason}</p>}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={creating} title="Nueva reserva (en nombre de un tercero)" onClose={() => setCreating(false)} size="lg" footer={<><Button variant="ghost" onClick={() => setCreating(false)}>Volver</Button><Button loading={create.isPending} disabled={!form.onBehalfOf || !selectedSpace} onClick={() => create.mutate(undefined)}>Crear reserva</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          {creating && <PersonPicker label="Solicitante" value={form.onBehalfOf} onChange={(id) => setForm({ ...form, onBehalfOf: id })} />}
          <FormField label="Espacio" required>
            {(p) => <Select {...p} value={selectedSpace?.id ?? ''} onChange={(e) => setForm({ ...form, spaceId: e.target.value })}><option value="">Selecciona…</option>{spaces.data?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>}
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

interface ListProps {
  all: Reservation[]
  filter: RequestStatus | 'Todas'
  setFilter: (f: RequestStatus | 'Todas') => void
  text: string
  setText: (t: string) => void
  onOpen: (r: Reservation) => void
}

/** Búsqueda arriba, filtros debajo (ambos centrados), tabla sin columna de acciones y paginación de 10. */
function ReservationList({ all, filter, setFilter, text, setText, onOpen }: ListProps) {
  const q = text.trim().toLowerCase()
  const count = (s: RequestStatus) => all.filter((r) => r.status === s).length
  const rows = all.filter((r) => (filter === 'Todas' || r.status === filter) && (!q || `${r.id} ${r.requesterName} ${r.spaceName} ${r.purpose}`.toLowerCase().includes(q)))
  const pg = usePagination(rows, `${filter}|${q}`)

  return (
    <>
      <ListToolbar search={text} onSearch={setText} placeholder="Buscar por radicado, solicitante, espacio o propósito…">
        <Segmented label="Filtrar por estado" value={filter} onChange={setFilter} className="sm:justify-center" options={[{ value: 'Todas', label: 'Todas', count: all.length }, ...((['Pendiente', 'Aprobada', 'Rechazada', 'Cancelada'] as const).map((s) => ({ value: s, label: s, count: count(s) })))]} />
      </ListToolbar>
      {!rows.length ? (
        <EmptyState icon="door-open" title="Sin reservas" description="No hay reservas con ese estado o búsqueda." />
      ) : (
        <>
          <DataTable
            caption="Reservas"
            rows={pg.slice}
            rowKey={(r) => r.id}
            onRowClick={onOpen}
            columns={[
              { header: 'Solicitante', cell: (r) => <><p className="font-semibold">{r.requesterName}</p><p className="font-mono text-xs text-ink-soft">#{r.id}</p></> },
              { header: 'Espacio', cell: (r) => <><p>{r.spaceName}</p><p className="text-xs text-ink-soft">{r.purpose} · {r.attendees} pers.</p></> },
              { header: 'Fecha y hora', cell: (r) => `${fmtShort(r.date)} · ${fmtTime(r.start)} – ${fmtTime(r.end)}` },
              { header: 'Estado', cell: (r) => <StatusBadge status={r.statusLabel ?? r.status} /> },
            ]}
          />
          <Pagination page={pg.page} pages={pg.pages} total={pg.total} onChange={pg.setPage} />
        </>
      )}
    </>
  )
}
