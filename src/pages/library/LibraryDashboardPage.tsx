import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardHeading, DashboardCard } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { QueryBoundary } from '@/components/ui/States'
import { useAuth } from '@/context/AuthContext'
import { qk, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { fmtShort, fmtTime, today } from '@/utils/dates'

/** Panel principal del personal de biblioteca: pendientes y accesos rápidos. */
export default function LibraryDashboardPage() {
  const { user } = useAuth()
  const training = useQuery({ queryKey: qk.trainingRequests, queryFn: () => services.training.listRequests() })
  const reservations = useQuery({ queryKey: qk.reservations(), queryFn: () => services.spaces.listReservations() })
  const appointments = useQuery({ queryKey: qk.appointments({}), queryFn: () => services.advisory.listAppointments() })
  const tablets = useQuery({ queryKey: qk.tablets, queryFn: () => services.tablets.list() })

  const pendingTraining = training.data?.filter((r) => r.status === 'Pendiente') ?? []
  const pendingRes = reservations.data?.filter((r) => r.status === 'Pendiente') ?? []
  const todayAppts = appointments.data?.filter((a) => a.date === today() && a.status === 'Agendada').length ?? 0
  const available = tablets.data?.filter((t) => t.status === 'Disponible').length ?? 0

  return (
    <>
      <PageHeader title={`Panel principal`} description={`Bienvenido/a, ${user?.name}. Estos son los pendientes de hoy (datos de demostración).`} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardCard label="Capacitaciones por revisar" value={pendingTraining.length} icon="graduation-cap" tone="violet" />
        <DashboardCard label="Reservas por aprobar" value={pendingRes.length} icon="door-open" tone="lime" />
        <DashboardCard label="Asesorías de hoy" value={todayAppts} icon="headset" tone="cyan" />
        <DashboardCard label="Tablets disponibles" value={available} icon="tablet" tone="orange" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeading title="Solicitudes recientes" subtitle="Pendientes de decisión" />
          <QueryBoundary query={reservations}>
            {() => (
              <ul className="divide-y divide-line">
                {pendingTraining.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div><p className="font-bold">{r.requesterName}</p><p className="text-sm text-ink-soft">Capacitación · {r.lineName} · {fmtShort(r.date)}</p></div>
                    <div className="flex items-center gap-2"><StatusBadge status={r.status} /><Link to="/biblioteca/capacitaciones" className="text-sm font-bold text-brand-700">Revisar</Link></div>
                  </li>
                ))}
                {pendingRes.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div><p className="font-bold">{r.requesterName}</p><p className="text-sm text-ink-soft">Reserva · {r.spaceName} · {fmtShort(r.date)} {fmtTime(r.start)}</p></div>
                    <div className="flex items-center gap-2"><StatusBadge status={r.status} /><Link to="/biblioteca/reservas" className="text-sm font-bold text-brand-700">Revisar</Link></div>
                  </li>
                ))}
                {pendingTraining.length + pendingRes.length === 0 && <li className="py-6 text-center text-sm text-ink-soft">No hay solicitudes pendientes. ¡Todo al día!</li>}
              </ul>
            )}
          </QueryBoundary>
        </Card>
        <Card>
          <CardHeading title="Accesos rápidos" />
          <div className="space-y-2">
            <Button to="/biblioteca/reservas" variant="soft" icon="door-open" full>Gestionar reservas</Button>
            <Button to="/biblioteca/capacitaciones" variant="soft" icon="graduation-cap" full>Solicitudes de capacitación</Button>
            <Button to="/biblioteca/bloqueos" variant="soft" icon="ban" full>Bloquear un espacio</Button>
            <Button to="/biblioteca/tablets" variant="soft" icon="tablet" full>Inventario de tablets</Button>
          </div>
        </Card>
      </div>
    </>
  )
}
