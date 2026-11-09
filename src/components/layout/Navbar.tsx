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
  cn(
    'relative rounded-xl px-3.5 py-2 text-sm font-semibold transition-all duration-200 ease-out',
    isActive
      ? 'text-brand-700 bg-brand-50/90 font-bold shadow-xs ring-1 ring-brand-200/60'
      : 'text-ink-soft hover:text-brand-700 hover:bg-brand-50/60 hover:scale-[1.03] active:scale-[0.98]'
  )

export function Navbar({ showPills = true }: { showPills?: boolean }) {
  const { user, role, signOut } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 border-b border-brand-100/80 bg-white/95 backdrop-blur-md shadow-xs">
      {/* Cintillo Superior Institucional UPC (Pág. 19 y símbolos institucionales) */}
      <div className="bg-gradient-to-r from-brand-900 via-brand-700 to-brand-800 text-white text-[11px] font-semibold py-1 px-4 sm:px-6">
        <div className="mx-auto flex max-w-[88rem] items-center justify-between">
          <div className="flex items-center gap-2 tracking-wide">
            <span className="size-2 rounded-full bg-lime animate-pulse" />
            <span className="hidden sm:inline uppercase text-brand-100">Universidad Popular del Cesar</span>
            <span className="hidden sm:inline text-brand-300">·</span>
            <span className="text-lime font-bold uppercase tracking-wider">Sistema Institucional de Bibliotecas</span>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-brand-200">
            <span className="hidden md:inline">Sede Valledupar · Hurtado y Sabanas</span>
            <span className="rounded bg-brand-800/80 px-2 py-0.5 text-[10px] font-bold text-white uppercase border border-white/10">
              Portal Oficial
            </span>
          </div>
        </div>
      </div>

      {/* Navegación Principal */}
      <div className="mx-auto grid max-w-[88rem] grid-cols-[1fr_auto] items-center gap-4 px-4 py-3 lg:grid-cols-[1fr_auto_1fr] sm:px-6">
        <div className="justify-self-start">
          <Logo />
        </div>

        <nav aria-label="Principal" className="hidden items-center justify-center gap-1.5 lg:flex">
          {publicNav.map((i) => (
            <NavLink key={i.to} to={i.to} end={i.to === '/'} className={linkClass}>
              {i.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center justify-self-end gap-2.5">
          <RoleSwitcher className="hidden xl:block" />
          {user ? (
            <>
              <NotificationBell />
              <Link
                to="/mi-espacio"
                aria-label="Ir a mi cuenta"
                className="hidden items-center gap-2.5 rounded-full border border-brand-200 bg-white py-1.5 pl-1.5 pr-4 transition-all duration-200 hover:border-brand-600 hover:bg-brand-50 hover:shadow-md hover:scale-[1.02] active:scale-[0.98] sm:flex"
              >
                <Avatar name={user.name} photo={user.photo} className="size-9 text-xs ring-2 ring-brand-500/30" />
                <span className="leading-tight">
                  <span className="block text-sm font-bold text-ink">{user.name}</span>
                  <span className="block text-xs font-semibold text-brand-700">{roleLabels[role]}</span>
                </span>
              </Link>
              <button
                type="button"
                aria-label="Cerrar sesión"
                onClick={async () => {
                  await signOut()
                  navigate('/')
                }}
                className="grid size-11 place-items-center rounded-xl bg-tint text-ink-soft transition-all duration-200 hover:bg-brand-100 hover:text-brand-800 hover:scale-105 active:scale-95 shadow-xs"
              >
                <Icon name="log-out" />
              </button>
            </>
          ) : (
            <Button to="/login" icon="user" className="h-11 px-5 shadow-sm hover:shadow-md">
              Iniciar sesión
            </Button>
          )}
          <button
            type="button"
            aria-label="Abrir menú"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className="grid size-11 place-items-center rounded-xl bg-tint text-ink transition-all duration-200 hover:bg-brand-50 hover:scale-105 active:scale-95 lg:hidden"
          >
            <Icon name={open ? 'x' : 'menu'} />
          </button>
        </div>
      </div>

      {open && (
        <nav
          aria-label="Menú móvil"
          className="animate-slide-down space-y-1.5 border-t border-line bg-white px-4 py-3 shadow-xl lg:hidden"
        >
          {user && (
            <Link
              to="/mi-espacio"
              onClick={() => setOpen(false)}
              className="mb-2 flex items-center gap-3 rounded-xl bg-brand-50/70 p-3 transition-colors hover:bg-brand-100/80"
            >
              <Avatar name={user.name} photo={user.photo} />
              <span className="leading-tight">
                <span className="block text-sm font-bold">{user.name}</span>
                <span className="block text-xs text-brand-700 font-semibold">{roleLabels[role]} · Mi espacio</span>
              </span>
            </Link>
          )}
          {publicNav.map((i) => (
            <NavLink
              key={i.to}
              to={i.to}
              end={i.to === '/'}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-200',
                  isActive ? 'bg-brand-50 text-brand-700 font-bold border-l-4 border-brand-600' : 'text-ink-soft hover:bg-tint hover:text-brand-700'
                )
              }
            >
              <Icon name={i.icon} />
              {i.label}
            </NavLink>
          ))}
          <RoleSwitcher className="block pt-2" />
        </nav>
      )}

      {showPills && (
        <div className="border-t border-brand-100/60 bg-gradient-to-b from-brand-50/40 to-white/90">
          <ul className="mx-auto flex w-max max-w-full gap-2.5 overflow-x-auto px-4 py-2 sm:px-6">
            {servicePills.map((p) => {
              const t = toneStyles[p.tone]
              return (
                <li key={p.to} className="shrink-0">
                  <NavLink
                    to={p.to}
                    className={({ isActive }) =>
                      cn(
                        'group flex items-center gap-2 rounded-full border-2 px-3.5 py-1 text-xs font-bold uppercase tracking-wide',
                        'transition-all duration-200 ease-out hover:scale-[1.04] active:scale-[0.98] hover:shadow-md hover:-translate-y-0.5',
                        t.border,
                        isActive ? 'bg-white shadow-sm ring-2 ring-brand-500/20' : 'bg-white/80 hover:bg-white'
                      )
                    }
                  >
                    <span className={cn('grid size-6 place-items-center rounded-full transition-transform duration-200 group-hover:scale-110 group-hover:rotate-6', t.bg, t.text)}>
                      <Icon name={p.icon} size={13} />
                    </span>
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
