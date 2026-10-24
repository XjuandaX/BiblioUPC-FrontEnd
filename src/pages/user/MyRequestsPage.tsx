import { useMemo, useState } from 'react'
import type { RequestStatus, ServiceKind, ServiceRequest } from '@/types'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Segmented } from '@/components/ui/Segmented'
import { Select, Input } from '@/components/ui/FormField'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { RescheduleModal } from '@/components/domain/RescheduleModal'
import { useAuth } from '@/context/AuthContext'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { fmt, fmtDateTime } from '@/utils/dates'
import { cn } from '@/utils/misc'

const kindLabels: Record<ServiceKind, string> = { capacitacion: 'Capacitación', asesoria: 'Asesoría', espacio: 'Reserva de espacio', tablet: 'Préstamo de tablet', deposito: 'Depósito de trabajo' }
const kindTone: Record<ServiceKind, string> = { capacitacion: 'border-l-violet', asesoria: 'border-l-cyan', espacio: 'border-l-lime', tablet: 'border-l-orange', deposito: 'border-l-brand-700' }
const statuses: RequestStatus[] = ['Pendiente', 'En revisión', 'Aprobada', 'Rechazada', 'Completada', 'Cancelada']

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
  const appointments = useQuery({ queryKey: qk.appointments({ userId: user?.id }), queryFn: () => services.advisory.listAppointments({ userId: user!.id }), enabled: !!user })
  const appointmentOf = (id: string) => appointments.data?.find((a) => a.id === id && a.status === 'Agendada') ?? null
  const cancel = useAction((id: string) => services.requests.cancel(id), {
    success: 'Solicitud cancelada.',
    invalidate: ['requests', 'reservations', 'trainingRequests', 'appointments', 'slots', 'week', 'month', 'loans'],
    onSuccess: () => setToCancel(null),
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
          options={[{ value: 'Todas', label: 'Todas', count: all.length }, ...statuses.map((s) => ({ value: s, label: s, count: count(s) }))]}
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

      <QueryBoundary query={query} isEmpty={() => filtered.length === 0} empty={<EmptyState icon="clipboard-list" title="No encontramos solicitudes" description="Cambia los filtros o crea una nueva solicitud desde el catálogo de servicios." action={<Button to="/servicios">Ver servicios</Button>} />}>
        {() => (
          <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
            <ul className="space-y-3" aria-label="Solicitudes registradas">
              {filtered.map((r) => (
                <li key={r.id}>
                  <button type="button" onClick={() => setSelectedId(r.id)} aria-pressed={selected?.id === r.id} className={cn('w-full rounded-2xl border border-l-4 bg-white p-4 text-left transition-shadow hover:shadow-md', kindTone[r.kind], selected?.id === r.id ? 'border-brand-600 shadow-md' : 'border-line/70')}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-ink-soft">{kindLabels[r.kind]}</span>
                      <StatusBadge status={r.status} />
                    </div>
                    <p className="mt-1 font-bold">{r.title}</p>
                    <p className="font-mono text-xs text-ink-soft">Radicado: #{r.id}</p>
                    <p className="mt-2 text-xs text-ink-soft">Actualizada: {fmtDateTime(r.updatedAt)}</p>
                  </button>
                </li>
              ))}
            </ul>

            {selected && (
              <Card className="h-fit lg:sticky lg:top-32">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="font-mono text-xl font-extrabold">#{selected.id}</h2>
                  <StatusBadge status={selected.status} />
                </div>
                <p className="mt-1 text-sm text-ink-soft">Fecha de radicación: {fmtDateTime(selected.createdAt)}</p>
                <div className="mt-4 rounded-xl bg-tint p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-brand-700">{kindLabels[selected.kind]}</p>
                  <p className="text-lg font-extrabold">{selected.title}</p>
                </div>
                <dl className="mt-4 grid gap-3 sm:grid-cols-2 text-sm">
                  <div className="rounded-xl bg-tint p-3"><dt className="text-[11px] font-bold uppercase text-ink-soft">Fecha programada</dt><dd className="font-semibold">{selected.scheduledFor ? fmt(selected.scheduledFor, "EEEE d 'de' MMMM, yyyy") : 'Por definir'}</dd></div>
                  <div className="rounded-xl bg-tint p-3"><dt className="text-[11px] font-bold uppercase text-ink-soft">Última actualización</dt><dd className="font-semibold">{fmtDateTime(selected.updatedAt)}</dd></div>
                </dl>
                {selected.detail && <p className="mt-4 border-l-4 border-line pl-3 text-sm italic text-ink-soft">“{selected.detail}”</p>}
                {selected.reason && (
                  <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                    <p className="font-bold">{selected.status === 'Rechazada' ? 'Motivo del rechazo' : 'Observación'}</p>
                    <p>{selected.reason}</p>
                  </div>
                )}
                <div className="mt-5 flex flex-wrap gap-2">
                  {selected.kind === 'asesoria' && appointmentOf(selected.id) && (
                    <Button variant="soft" icon="calendar-days" onClick={() => setRescheduleId(selected.id)}>Reprogramar</Button>
                  )}
                  {['Pendiente', 'En revisión', 'Aprobada'].includes(selected.status) && (
                    <Button variant="dangerSoft" icon="x-circle" onClick={() => setToCancel(selected)}>Cancelar solicitud</Button>
                  )}
                  {selected.status === 'Rechazada' && selected.kind === 'espacio' && <Button to="/espacios" icon="door-open">Solicitar otro espacio</Button>}
                </div>
              </Card>
            )}
          </div>
        )}
      </QueryBoundary>

      <RescheduleModal appointment={rescheduleId ? appointmentOf(rescheduleId) : null} onClose={() => setRescheduleId(null)} />
      <ConfirmDialog
        open={!!toCancel}
        title="¿Cancelar esta solicitud?"
        message={toCancel ? `Se cancelará ${toCancel.title} (#${toCancel.id}). Esta acción no se puede deshacer.` : undefined}
        confirmLabel="Sí, cancelar"
        tone="danger"
        loading={cancel.isPending}
        onConfirm={() => toCancel && cancel.mutate(toCancel.id)}
        onCancel={() => setToCancel(null)}
      />
    </>
  )
}
