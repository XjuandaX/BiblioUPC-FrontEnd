import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardHeading, DashboardCard } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { useAuth } from '@/context/AuthContext'
import { useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { addDaysISO, fmtTime, mondayOf, today } from '@/utils/dates'

export default function FacilitatorDashboardPage() {
  const { user } = useAuth()
  const monday = mondayOf(today())
  // La agenda trae lo que atiende el usuario: aprobadas por atender y ya registradas (últimos 30 días y esta semana).
  const from = addDaysISO(today(), -30)
  const to = addDaysISO(monday, 6)
  const query = useQuery({ queryKey: ['agenda', from, to], queryFn: () => services.advisory.listAgenda(from, to) })

  return (
    <>
      <PageHeader title={`Hola, ${user?.name ?? ''}`} description="Resumen de tu agenda de asesorías." actions={<Button to="/facilitador/agenda" icon="calendar-days">Abrir agenda</Button>} />
      <QueryBoundary query={query}>
        {(all) => {
          const active = all.filter((a) => a.status === 'Aprobada')
          const todayList = active.filter((a) => a.date === today())
          const week = active.filter((a) => a.date >= monday && a.date <= addDaysISO(monday, 6))
          return (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 max-sm:[&>*:last-child:nth-child(odd)]:col-span-2">
                <DashboardCard label="Asesorías de hoy" value={todayList.length} icon="calendar-days" tone="asesorias" />
                <DashboardCard label="Por atender esta semana" value={week.length} icon="clipboard-list" tone="brand" />
                <DashboardCard label="Completadas (30 días)" value={all.filter((a) => a.status === 'Completada').length} icon="check-circle" tone="capacitaciones" />
              </div>
              <Card>
                <CardHeading title="Asesorías de hoy" />
                {todayList.length === 0 ? <EmptyState icon="calendar-days" title="Sin asesorías hoy" /> : (
                  <ul className="divide-y divide-line">
                    {todayList.map((a) => (
                      <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                        <div><p className="font-bold">{fmtTime(a.time)} · {a.requester?.name ?? 'Solicitante'}</p><p className="text-sm text-ink-soft">{a.topicName} · {a.modality}</p></div>
                        <StatusBadge status={a.status === 'Aprobada' ? 'Por atender' : a.status} tone={a.status === 'Aprobada' ? 'blue' : undefined} />
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          )
        }}
      </QueryBoundary>
    </>
  )
}
