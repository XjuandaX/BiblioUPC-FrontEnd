import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardHeading, DashboardCard } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { useAuth } from '@/context/AuthContext'
import { qk, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { addDaysISO, fmtTime, mondayOf, today } from '@/utils/dates'

export default function FacilitatorDashboardPage() {
  const { user, role } = useAuth()
  const filter = { facilitatorId: role === 'facilitador' ? user?.id : undefined }
  const query = useQuery({ queryKey: qk.appointments(filter), queryFn: () => services.advisory.listAppointments(filter) })
  const monday = mondayOf(today())

  return (
    <>
      <PageHeader title={`Hola, ${user?.name ?? ''}`} description="Resumen de tu agenda de asesorías." actions={<Button to="/facilitador/agenda" icon="calendar-days">Abrir agenda</Button>} />
      <QueryBoundary query={query}>
        {(all) => {
          const active = all.filter((a) => a.status === 'Agendada')
          const todayList = active.filter((a) => a.date === today())
          const week = active.filter((a) => a.date >= monday && a.date <= addDaysISO(monday, 5))
          return (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <DashboardCard label="Citas de hoy" value={todayList.length} icon="calendar-days" tone="cyan" />
                <DashboardCard label="Citas de la semana" value={week.length} icon="clipboard-list" tone="brand" />
                <DashboardCard label="Atenciones completadas" value={all.filter((a) => a.status === 'Completada').length} icon="check-circle" tone="violet" />
              </div>
              <Card>
                <CardHeading title="Próximas citas de hoy" />
                {todayList.length === 0 ? <EmptyState icon="calendar-days" title="Sin citas hoy" /> : (
                  <ul className="divide-y divide-line">
                    {todayList.map((a) => (
                      <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                        <div><p className="font-bold">{fmtTime(a.time)} · {a.requesterName}</p><p className="text-sm text-ink-soft">{a.topicName} · {a.modality}</p></div>
                        <StatusBadge status={a.status} />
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
