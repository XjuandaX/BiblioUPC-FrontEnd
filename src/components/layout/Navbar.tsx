import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { publicNav, servicePills } from '@/config/navigation'
import { roleLabels } from '@/config/roles'
import { cn } from '@/utils/misc'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { toneStyles } from '@/components/ui/Card'
import { Logo } from './Logo'
import { NotificationBell } from '@/components/domain/NotificationBell'
import { RoleSwitcher } from './RoleSwitcher'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn('rounded-lg px-3 py-2 text-sm font-semibold transition-colors', isActive ? 'text-brand-700 underline decoration-2 underline-offset-8' : 'text-ink-soft hover:text-brand-700')

export function Navbar({ showPills = true }: { showPills?: boolean }) {
  const { user, role, signOut } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      {/* Tres columnas iguales: logo | menú (centrado) | usuario */}
      <div className="mx-auto grid max-w-[88rem] grid-cols-[1fr_auto] items-center gap-4 px-4 py-3 lg:grid-cols-[1fr_auto_1fr] sm:px-5">
        <div className="justify-self-start"><Logo /></div>

        <nav aria-label="Principal" className="hidden items-center justify-center gap-1 lg:flex">
          {publicNav.map((i) => (
            <NavLink key={i.to} to={i.to} end={i.to === '/'} className={linkClass}>{i.label}</NavLink>
          ))}
        </nav>

        <div className="flex items-center justify-self-end gap-2">
          <RoleSwitcher className="hidden xl:block" />
          {user ? (
            <>
              <NotificationBell />
              <Link to="/mi-espacio" aria-label="Ir a mi cuenta" className="hidden items-center gap-2 rounded-full border border-line bg-white py-1.5 pl-1.5 pr-4 transition-colors hover:border-brand-600 hover:bg-brand-50 sm:flex">
                <Avatar name={user.name} photo={user.photo} className="size-9 text-xs" />
                <span className="leading-tight">
                  <span className="block text-sm font-bold">{user.name}</span>
                  <span className="block text-xs text-brand-700">{roleLabels[role]}</span>
                </span>
              </Link>
              <button
                type="button"
                aria-label="Cerrar sesión"
                onClick={async () => { await signOut(); navigate('/') }}
                className="grid size-11 place-items-center rounded-xl bg-tint text-ink-soft hover:bg-brand-100"
              >
                <Icon name="log-out" />
              </button>
            </>
          ) : (
            <Button to="/login" icon="user" className="h-11 px-5">Iniciar sesión</Button>
          )}
          <button
            type="button"
            aria-label="Abrir menú"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className="grid size-11 place-items-center rounded-xl bg-tint lg:hidden"
          >
            <Icon name={open ? 'x' : 'menu'} />
          </button>
        </div>
      </div>

      {open && (
        <nav aria-label="Menú móvil" className="space-y-1 border-t border-line bg-white px-4 py-3 lg:hidden">
          {user && (
            <Link to="/mi-espacio" onClick={() => setOpen(false)} className="mb-2 flex items-center gap-3 rounded-xl bg-tint p-3">
              <Avatar name={user.name} photo={user.photo} />
              <span className="leading-tight"><span className="block text-sm font-bold">{user.name}</span><span className="block text-xs text-brand-700">{roleLabels[role]} · ir a mi cuenta</span></span>
            </Link>
          )}
          {publicNav.map((i) => (
            <NavLink key={i.to} to={i.to} end={i.to === '/'} onClick={() => setOpen(false)} className={({ isActive }) => cn('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold', isActive ? 'bg-brand-50 text-brand-700' : 'text-ink-soft')}>
              <Icon name={i.icon} />{i.label}
            </NavLink>
          ))}
          <RoleSwitcher className="block pt-2" />
        </nav>
      )}

      {showPills && (
        <div className="border-t border-line/60 bg-white">
          <ul className="mx-auto flex w-max max-w-full gap-2 overflow-x-auto px-4 py-2.5 sm:px-6">
            {servicePills.map((p) => {
              const t = toneStyles[p.tone]
              return (
                <li key={p.to} className="shrink-0">
                  <NavLink to={p.to} className={({ isActive }) => cn('flex items-center gap-2 rounded-full border-2 px-4 py-1.5 text-xs font-bold uppercase tracking-wide transition-shadow hover:shadow-md', t.border, isActive && 'bg-tint')}>
                    <span className={cn('grid size-6 place-items-center rounded-full', t.bg, t.text)}><Icon name={p.icon} size={13} /></span>
                    <span className={t.text}>{p.label}</span>
                  </NavLink>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </header>
  )
}
