import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Segmented } from '@/components/ui/Segmented'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { notificationIcon } from '@/components/domain/NotificationBell'
import { useAuth } from '@/context/AuthContext'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { fmtDateTime } from '@/utils/dates'
import { cn } from '@/utils/misc'

const emailTone = { Enviada: 'green', Pendiente: 'amber', Fallida: 'red', 'Sin correo': 'gray' } as const

/** HU-27: historial de notificaciones con el estado de envío del correo. */
export default function NotificationsPage() {
  const { user } = useAuth()
  const [filter, setFilter] = useState<'todas' | 'sin-leer'>('todas')
  const query = useQuery({ queryKey: qk.notifications(user?.id), queryFn: () => services.notifications.listForUser(user!.id), enabled: !!user })
  const markAll = useAction(() => services.notifications.markAllRead(user!.id), { success: 'Todas las notificaciones quedaron como leídas.' })
  const markOne = useAction((id: string) => services.notifications.markRead(id))

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-soft">Mensajes sobre tus solicitudes y reservas. Cada aviso indica si también se envió a tu correo institucional.</p>
        <Button variant="soft" icon="check" disabled={!query.data?.some((n) => !n.read)} onClick={() => markAll.mutate(undefined)}>Marcar todas como leídas</Button>
      </div>
      <QueryBoundary query={query}>
        {(all) => {
          const list = all.filter((n) => filter === 'todas' || !n.read)
          return (
            <>
              <Segmented label="Filtrar" className="mb-4" value={filter} onChange={setFilter} options={[{ value: 'todas', label: 'Todas', count: all.length }, { value: 'sin-leer', label: 'Sin leer', count: all.filter((n) => !n.read).length }]} />
              {list.length === 0 ? (
                <EmptyState icon="bell" title="No hay notificaciones" description="Cuando crees, apruebes o canceles una solicitud te avisaremos aquí y por correo." />
              ) : (
                <Card padded={false} className="divide-y divide-line">
                  {list.map((n) => (
                    <article key={n.id} className={cn('flex flex-wrap items-start gap-4 p-4', !n.read && 'bg-brand-50/50')}>
                      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-brand-700 shadow-sm"><Icon name={notificationIcon[n.kind]} /></span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold">{n.title}</h3>
                          {!n.read && <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">Nueva</span>}
                        </div>
                        <p className="mt-0.5 text-sm text-ink-soft">{n.message}</p>
                        <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-soft">
                          {fmtDateTime(n.createdAt)}{n.emailStatus && <> · Correo: <StatusBadge status={n.emailStatus} tone={emailTone[n.emailStatus]} /></>}
                          {n.link && <Link to={n.link} onClick={() => markOne.mutate(n.id)} className="font-bold text-brand-700 hover:underline">Ver detalle</Link>}
                        </p>
                      </div>
                      {!n.read && <Button size="sm" variant="ghost" onClick={() => markOne.mutate(n.id)}>Marcar como leída</Button>}
                    </article>
                  ))}
                </Card>
              )}
            </>
          )
        }}
      </QueryBoundary>
    </>
  )
}
