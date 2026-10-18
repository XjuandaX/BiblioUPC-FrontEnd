import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { publicNav, servicePills } from '@/config/navigation'
import { homeByRole, institutionalRoles, roleLabels, staffRoles } from '@/config/roles'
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
  const loggedIn = !!user

  const items = [
    ...publicNav,
    ...(institutionalRoles.includes(role) ? [{ label: 'Mi cuenta', to: '/mi-espacio', icon: 'user' }] : []),
  ]

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
        <Logo />
        <nav aria-label="Principal" className="ml-6 hidden items-center gap-1 lg:flex">
          {items.map((i) => (
            <NavLink key={i.to} to={i.to} end={i.to === '/'} className={linkClass}>{i.label}</NavLink>
          ))}
          {staffRoles.includes(role) && (
            <NavLink to={homeByRole[role]} className={linkClass}>Gestión</NavLink>
          )}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <RoleSwitcher className="hidden xl:block" />
          {loggedIn ? (
            <>
              <NotificationBell />
              <div className="hidden items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-3 sm:flex">
                <Avatar name={user.name} photo={user.photo} className="size-8 text-xs" />
                <span className="leading-tight">
                  <span className="block text-xs font-bold">{user.name}</span>
                  <span className="block text-[11px] text-brand-700">{roleLabels[role]}</span>
                </span>
              </div>
              <button
                type="button"
                aria-label="Cerrar sesión"
                onClick={async () => { await signOut(); navigate('/') }}
                className="grid size-10 place-items-center rounded-xl bg-tint text-ink-soft hover:bg-brand-100"
              >
                <Icon name="log-out" />
              </button>
            </>
          ) : (
            <Button to="/login" icon="user" size="sm">Iniciar sesión</Button>
          )}
          <button
            type="button"
            aria-label="Abrir menú"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className="grid size-10 place-items-center rounded-xl bg-tint lg:hidden"
          >
            <Icon name={open ? 'x' : 'menu'} />
          </button>
        </div>
      </div>

      {open && (
        <nav aria-label="Menú móvil" className="space-y-1 border-t border-line bg-white px-4 py-3 lg:hidden">
          {[...items, ...(staffRoles.includes(role) ? [{ label: 'Gestión', to: homeByRole[role], icon: 'layout-dashboard' }] : [])].map((i) => (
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
