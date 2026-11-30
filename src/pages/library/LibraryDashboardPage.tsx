import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardHeading, DashboardCard } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { Icon } from '@/components/ui/Icon'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { ServiceDonut } from '@/components/domain/StatsCharts'
import { useAuth } from '@/context/AuthContext'
import { areaLabels, canManageSpaceCatalog } from '@/config/roles'
import { qk, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { fmtShort, fmtTime, today } from '@/utils/dates'
import { defaultStatsFilters } from '@/utils/stats'

// Las estadísticas solo las consulta el administrador (permiso statistics.view_reports).
const statsFilters = defaultStatsFilters('semestre')

/** Panel de gestión: muestra únicamente las áreas que el usuario puede administrar. */
export default function LibraryDashboardPage() {
  const { user, role, canArea } = useAuth()
  const isAdmin = role === 'administrador'
  const training = useQuery({ queryKey: qk.trainingRequests, queryFn: () => services.training.listRequests(), enabled: canArea('capacitaciones') })
  const reservations = useQuery({ queryKey: qk.reservations(), queryFn: () => services.spaces.listReservations(), enabled: canArea('espacios') })
  // Asesorías: el administrador ve las solicitudes por aprobar; el facilitador, las de hoy en su agenda.
  const advisoryCount = useQuery({
    queryKey: ['advisoryInbox', 'dashboard', isAdmin],
    queryFn: () => (isAdmin ? services.advisory.listInbox({ page: 1, pageSize: 1, status: 'Pendiente' }).then((p) => p.count) : services.advisory.listAgenda(today(), today()).then((l) => l.filter((a) => a.status === 'Aprobada').length)),
    enabled: canArea('asesorias'),
  })
  const tablets = useQuery({ queryKey: qk.tablets, queryFn: () => services.tablets.list(), enabled: canArea('tablets') })
  const loans = useQuery({ queryKey: qk.loans(), queryFn: () => services.tablets.listLoans(), enabled: canArea('tablets'), refetchInterval: 15000 })
  const stats = useQuery({ queryKey: qk.stats(statsFilters), queryFn: () => services.statistics.getReport(statsFilters), enabled: isAdmin })

  const overdueLoans = loans.data?.filter((l) => l.status === 'Vencida').length ?? 0
  const pendingTraining = training.data?.filter((r) => r.status === 'Pendiente') ?? []
  const pendingRes = reservations.data?.filter((r) => r.status === 'Pendiente') ?? []
  const available = tablets.data?.filter((t) => t.status === 'Disponible').length ?? 0

  const areas = (['asesorias', 'capacitaciones', 'espacios', 'tablets'] as const).filter((a) => canArea(a))
  if (areas.length === 0) {
    return (
      <>
        <PageHeader title="Panel principal" description={`Bienvenido/a, ${user?.name}.`} />
        <EmptyState icon="lock" title="Tu rol aún no tiene áreas de gestión" description="Pide al administrador de la biblioteca que te asigne el rol de Facilitador o de Gestor de espacios." />
      </>
    )
  }

  const statsLink = <Button to="/admin/estadisticas" size="sm" variant="ghost" iconRight="arrow-right">Ver estadísticas</Button>

  return (
    <>
      <PageHeader title="Panel principal" description={`Bienvenido/a, ${user?.name}. Estas son tus áreas de gestión: ${areas.map((a) => areaLabels[a]).join(', ')}.`} />
      {canArea('tablets') && overdueLoans > 0 && (
        <Link to="/biblioteca/prestamos" className="mb-5 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
          <Icon name="alert-triangle" size={20} /> {overdueLoans} préstamo(s) de tablet vencido(s). Revisa y gestiona la devolución.
        </Link>
      )}

      <div className={isAdmin ? 'grid items-start gap-6 xl:grid-cols-5' : 'grid gap-6 xl:grid-cols-[1.5fr_1fr]'}>
        <div className={isAdmin ? 'grid auto-rows-fr grid-cols-2 gap-3 sm:gap-4 xl:col-span-2 [&>*:last-child:nth-child(odd)]:col-span-2' : 'grid content-start grid-cols-2 gap-3 sm:gap-4 xl:col-span-2 [&>*:last-child:nth-child(odd)]:col-span-2'}>
          {canArea('capacitaciones') && <DashboardCard label="Capacitaciones por revisar" value={pendingTraining.length} icon="graduation-cap" tone="capacitaciones" />}
          {canArea('espacios') && <DashboardCard label="Reservas por aprobar" value={pendingRes.length} icon="door-open" tone="espacios" />}
          {canArea('asesorias') && <DashboardCard label={isAdmin ? 'Asesorías por aprobar' : 'Asesorías de hoy'} value={advisoryCount.data ?? 0} icon="headset" tone="asesorias" />}
          {canArea('tablets') && <DashboardCard label="Tablets disponibles" value={available} icon="tablet" tone="tablets" />}
        </div>
        <Card className={isAdmin ? 'xl:col-span-3' : undefined}>
          <CardHeading title="Solicitudes pendientes" subtitle="Pendientes de decisión en tus áreas" />
          <ul className="divide-y divide-line">
            {canArea('capacitaciones') && pendingTraining.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div><p className="font-bold">{r.requesterName}</p><p className="text-sm text-ink-soft">Capacitación · {r.lineName} · {fmtShort(r.date)}</p></div>
                <div className="flex items-center gap-2"><StatusBadge status={r.statusLabel ?? r.status} /><Link to="/biblioteca/capacitaciones" className="text-sm font-bold text-brand-700">Revisar</Link></div>
              </li>
            ))}
            {canArea('espacios') && pendingRes.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div><p className="font-bold">{r.requesterName}</p><p className="text-sm text-ink-soft">Reserva · {r.spaceName} · {fmtShort(r.date)} {fmtTime(r.start)}</p></div>
                <div className="flex items-center gap-2"><StatusBadge status={r.statusLabel ?? r.status} /><Link to="/biblioteca/reservas" className="text-sm font-bold text-brand-700">Revisar</Link></div>
              </li>
            ))}
            {(canArea('capacitaciones') ? pendingTraining.length : 0) + (canArea('espacios') ? pendingRes.length : 0) === 0 && (
              <li className="py-6 text-center text-sm text-ink-soft">No hay solicitudes pendientes. ¡Todo al día!</li>
            )}
          </ul>
        </Card>
        {isAdmin && (
          <div className="min-w-0 xl:col-span-3">
            {stats.data && !stats.isError ? (
              <ServiceDonut data={stats.data.byService} total={stats.data.total} action={statsLink} compact />
            ) : (
              <Card>
                <CardHeading icon="pie-chart" title="Participación por servicio" action={statsLink} />
                <QueryBoundary query={stats}>{() => null}</QueryBoundary>
              </Card>
            )}
          </div>
        )}
        <Card className={isAdmin ? 'border-brand-100 bg-brand-50/70 xl:col-span-2' : 'border-brand-100 bg-brand-50/70'}>
          <CardHeading title="Accesos rápidos" />
          <div className={isAdmin ? 'grid grid-cols-2 gap-2 [&>a]:min-h-10 [&>a]:h-auto! [&>a]:px-2! [&>a]:py-2 [&>a]:text-center [&>a]:whitespace-normal! [&>a>svg]:shrink-0' : 'space-y-2'}>
            {isAdmin && <Button to="/admin/asesorias" variant="soft" icon="headset" full>Solicitudes de asesoría</Button>}
            {canArea('asesorias') && <Button to="/facilitador/agenda" variant="soft" icon="calendar-days" full>Agenda de asesorías</Button>}
            {canArea('capacitaciones') && <Button to="/biblioteca/capacitaciones" variant="soft" icon="graduation-cap" full>Solicitudes de capacitación</Button>}
            {canArea('espacios') && <Button to="/biblioteca/reservas" variant="soft" icon="door-open" full>Gestionar reservas</Button>}
            {canArea('espacios') && <Button to="/biblioteca/bloqueos" variant="soft" icon="ban" full>Bloquear un espacio</Button>}
            {canManageSpaceCatalog(user) && <Button to="/admin/espacios" variant="soft" icon="building" full>Catálogo de espacios</Button>}
            {canArea('tablets') && <Button to="/biblioteca/prestamos" variant="soft" icon="clipboard-list" full>Préstamos de tablets</Button>}
            {canArea('tablets') && <Button to="/biblioteca/tablets" variant="soft" icon="tablet" full>Inventario de tablets</Button>}
          </div>
        </Card>
      </div>
    </>
  )
}
