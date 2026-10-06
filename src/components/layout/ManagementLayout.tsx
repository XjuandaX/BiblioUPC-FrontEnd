import { useState } from 'react'
import { NavLink, Outlet, ScrollRestoration, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { canSee, managementNav } from '@/config/navigation'
import { roleLabels } from '@/config/roles'
import { cn, initials } from '@/utils/misc'
import { Icon } from '@/components/ui/Icon'
import { LogoMark } from './Logo'
import { RoleSwitcher } from './RoleSwitcher'

/** Layout del área de gestión (biblioteca, facilitador, administrador): sidebar + contenido. */
export function ManagementLayout() {
  const { user, role, signOut } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const groups = managementNav
    .map((g) => ({ ...g, items: g.items.filter((i) => canSee(i, role)) }))
    .filter((g) => g.items.length > 0)

  const sidebar = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center gap-3 px-5 py-5">
        <LogoMark className="size-11" />
        <div className="leading-tight">
          <p className="text-[11px] font-bold uppercase text-brand-700">Universidad Popular del Cesar</p>
          <p className="text-sm font-extrabold">CRAI UPC – Gestión</p>
        </div>
      </div>
      <nav aria-label="Gestión" className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
        {groups.map((g) => (
          <div key={g.title}>
            <p className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-ink-soft">{g.title}</p>
            <ul className="space-y-1">
              {g.items.map((i) => (
                <li key={i.to}>
                  <NavLink
                    to={i.to}
                    end={i.to === '/biblioteca' || i.to === '/facilitador'}
                    onClick={() => setOpen(false)}
                    className={({ isActive }) => cn('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors', isActive ? 'bg-brand-700 text-white' : 'text-ink-soft hover:bg-tint')}
                  >
                    <Icon name={i.icon} />
                    {i.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <NavLink to="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-soft hover:bg-tint">
          <Icon name="home" /> Ver portal público
        </NavLink>
      </nav>
      <button
        type="button"
        onClick={async () => { await signOut(); navigate('/') }}
        className="flex items-center gap-3 border-t border-line px-6 py-4 text-sm font-semibold text-red-600 hover:bg-red-50"
      >
        <Icon name="log-out" /> Cerrar sesión
      </button>
    </div>
  )

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[17.5rem_1fr]">
      <aside className="sticky top-0 hidden h-screen border-r border-line lg:block">{sidebar}</aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 shadow-2xl">{sidebar}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
          <button type="button" aria-label="Abrir menú" onClick={() => setOpen(true)} className="grid size-10 place-items-center rounded-xl bg-tint lg:hidden">
            <Icon name="menu" />
          </button>
          <p className="hidden text-sm text-ink-soft sm:block">Panel de gestión · datos de demostración</p>
          <div className="ml-auto flex items-center gap-3">
            <RoleSwitcher className="hidden sm:block" />
            {user && (
              <div className="flex items-center gap-2">
                <span className="hidden text-right leading-tight sm:block">
                  <span className="block text-sm font-bold">{user.name}</span>
                  <span className="block text-xs text-ink-soft">{roleLabels[role]}</span>
                </span>
                <span className="grid size-10 place-items-center rounded-full bg-brand-700 text-sm font-bold text-white">{initials(user.name)}</span>
              </div>
            )}
          </div>
        </header>
        <main className="flex-1 bg-canvas px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
      <ScrollRestoration />
    </div>
  )
}
