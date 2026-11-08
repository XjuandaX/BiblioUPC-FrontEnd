import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Icon } from '@/components/ui/Icon'
import { useAuth } from '@/context/AuthContext'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { fmtDateTime } from '@/utils/dates'
import { cn } from '@/utils/misc'

export const notificationIcon: Record<string, string> = {
  creada: 'send',
  aprobada: 'check-circle',
  rechazada: 'x-circle',
  modificada: 'pencil',
  cancelada: 'ban',
  finalizada: 'check',
  fecha: 'calendar-days',
  bloqueo: 'alert-triangle',
  recordatorio: 'clock',
  vencido: 'alert-triangle',
}

/** Campana de notificaciones: contador de no leídas y últimas notificaciones (HU-27). */
export function NotificationBell() {
  const { user } = useAuth()
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  const query = useQuery({
    queryKey: qk.notifications(user?.id),
    queryFn: () => services.notifications.listForUser(user!.id),
    enabled: !!user,
    refetchInterval: 8000,
  })
  const markAll = useAction(() => services.notifications.markAllRead(user!.id))

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', esc)
    }
  }, [open])

  if (!user) return null
  const list = query.data ?? []
  const unread = list.filter((n) => !n.read).length

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-label={`Notificaciones${unread ? `, ${unread} sin leer` : ''}`}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="relative grid size-10 place-items-center rounded-xl bg-tint text-ink-soft hover:bg-brand-100"
      >
        <Icon name="bell" />
        {unread > 0 && <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">{unread}</span>}
      </button>

      {open && (
        <div role="dialog" aria-label="Notificaciones" className="absolute right-0 z-50 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-line bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="font-bold">Notificaciones</p>
            <button type="button" disabled={!unread} onClick={() => markAll.mutate(undefined)} className="text-xs font-semibold text-brand-700 hover:underline disabled:opacity-40">Marcar todas como leídas</button>
          </div>
          <ul className="max-h-96 divide-y divide-line overflow-y-auto">
            {list.length === 0 && <li className="px-4 py-8 text-center text-sm text-ink-soft">No tienes notificaciones.</li>}
            {list.slice(0, 6).map((n) => (
              <li key={n.id}>
                <Link
                  to={n.link ?? '/mi-espacio/notificaciones'}
                  onClick={() => { void services.notifications.markRead(n.id).then(() => qc.invalidateQueries({ queryKey: ['notifications'] })); setOpen(false) }}
                  className={cn('flex gap-3 px-4 py-3 hover:bg-tint', !n.read && 'bg-brand-50/60')}
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-brand-700"><Icon name={notificationIcon[n.kind]} size={16} /></span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold">{n.title}</span>
                    <span className="line-clamp-2 block text-xs text-ink-soft">{n.message}</span>
                    <span className="mt-0.5 block text-[11px] text-ink-soft">{fmtDateTime(n.createdAt)}{n.emailStatus && ` · Correo: ${n.emailStatus}`}</span>
                  </span>
                  {!n.read && <span aria-label="Sin leer" className="mt-1 size-2 shrink-0 rounded-full bg-red-600" />}
                </Link>
              </li>
            ))}
          </ul>
          <Link to="/mi-espacio/notificaciones" onClick={() => setOpen(false)} className="block border-t border-line px-4 py-3 text-center text-sm font-bold text-brand-700 hover:bg-tint">Ver todas</Link>
        </div>
      )}
    </div>
  )
}
