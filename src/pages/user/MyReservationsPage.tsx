import { useState } from 'react'
import type { Reservation } from '@/types'
import { Button } from '@/components/ui/Button'
import { DataTable } from '@/components/ui/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Card } from '@/components/ui/Card'
import { useAuth } from '@/context/AuthContext'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { fmtShort, fmtTime } from '@/utils/dates'
import { canReserveSpaces } from '@/utils/misc'

export default function MyReservationsPage() {
  const { user } = useAuth()
  const [toCancel, setToCancel] = useState<Reservation | null>(null)
  const filter = { userId: user?.id }
  const query = useQuery({ queryKey: qk.reservations(filter), queryFn: () => services.spaces.listReservations(filter), enabled: !!user })
  const cancel = useAction((r: Reservation) => services.spaces.cancelOwn(r.id), {
    success: 'Reserva cancelada.',
    invalidate: ['reservations', 'requests', 'week', 'month', 'stats'],
    onSuccess: () => setToCancel(null),
  })

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-soft">{canReserveSpaces(user) ? 'Tus reservas de espacios y su estado. Una reserva pendiente se cancela antes del inicio; una aprobada, hasta el plazo mínimo antes.' : 'Los espacios los reservan docentes y administrativos. Aquí verías tus reservas.'}</p>
        {canReserveSpaces(user) && <Button to="/mi-espacio/reservar" icon="plus">Reservar espacio</Button>}
      </div>
      <Card padded={false} className="p-2 sm:p-4">
        <QueryBoundary query={query} isEmpty={(d) => d.length === 0} empty={<EmptyState icon="door-open" title="Aún no tienes reservas" description="Consulta la disponibilidad y reserva un espacio." action={<Button to="/espacios">Ver espacios</Button>} />}>
          {(rows) => (
            <DataTable
              caption="Mis reservas"
              rows={rows}
              rowKey={(r) => r.id}
              columns={[
                { header: 'Radicado', cell: (r) => <span className="font-mono text-xs">#{r.id}</span> },
                { header: 'Espacio', cell: (r) => <span className="font-semibold">{r.spaceName}</span> },
                { header: 'Fecha', cell: (r) => `${fmtShort(r.date)} · ${fmtTime(r.start)} – ${fmtTime(r.end)}` },
                { header: 'Estado', cell: (r) => <StatusBadge status={r.statusLabel ?? r.status} /> },
                {
                  header: 'Acciones',
                  hideLabelOnMobile: true,
                  cell: (r) => ['Pendiente', 'Aprobada'].includes(r.status) ? <Button size="sm" variant="dangerSoft" onClick={() => setToCancel(r)}>Cancelar</Button> : <span className="text-xs text-ink-soft">{r.history.at(-1)?.reason ?? '—'}</span>,
                },
              ]}
            />
          )}
        </QueryBoundary>
      </Card>
      <ConfirmDialog open={!!toCancel} title="¿Cancelar la reserva?" message={toCancel ? `${toCancel.spaceName} · ${fmtShort(toCancel.date)}, ${fmtTime(toCancel.start)}. Puedes cancelar hasta la hora de inicio.` : undefined} confirmLabel="Sí, cancelar" tone="danger" loading={cancel.isPending} onConfirm={() => toCancel && cancel.mutate(toCancel)} onCancel={() => setToCancel(null)} />
    </>
  )
}
