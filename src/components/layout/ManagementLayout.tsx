import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { canSee, managementNav, type NavItem } from '@/config/navigation'
import { roleLabels } from '@/config/roles'
import { cn } from '@/utils/misc'
import { Avatar } from '@/components/ui/Avatar'
import { Icon } from '@/components/ui/Icon'
import { LogoFull } from './Logo'
import { RoleSwitcher } from './RoleSwitcher'
import { NotificationBell } from '@/components/domain/NotificationBell'
import { useKoha } from '@/hooks/useKoha'

/** Ítem del sidebar con submenú desplegable. Se abre solo si alguna de sus rutas está activa. */
function SidebarGroup({ item, onNavigate }: { item: NavItem; onNavigate: () => void }) {
  const { pathname } = useLocation()
  const active = !!item.children?.some((c) => pathname.startsWith(c.to))
  const [open, setOpen] = useState(active)
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors', active ? 'bg-brand-50 text-brand-800' : 'text-ink-soft hover:bg-tint')}
      >
        <Icon name={item.icon} />
        <span className="flex-1 text-left">{item.label}</span>
        <Icon name="chevron-down" size={16} className={cn('transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <ul className="ml-5 mt-1 space-y-1 border-l border-line pl-3">
          {item.children!.map((c) => (
            <li key={c.to}>
              <NavLink to={c.to} onClick={onNavigate} className={({ isActive }) => cn('block rounded-lg px-3 py-2 text-sm font-semibold transition-colors', isActive ? 'bg-brand-700 text-white' : 'text-ink-soft hover:bg-tint')}>
                {c.label}
              </NavLink>
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

/** Nombre de la sección abierta (la ruta del menú que más se parece a la actual), para la cabecera en móvil. */
function currentSection(pathname: string) {
  let best: { label: string; len: number } | null = null
  for (const g of managementNav)
    for (const i of g.items)
      for (const c of [i, ...(i.children ?? [])])
        if ((pathname === c.to || pathname.startsWith(`${c.to}/`)) && (!best || c.to.length > best.len)) best = { label: c.label, len: c.to.length }
  if (pathname.startsWith('/facilitador') && (!best || best.len < '/facilitador'.length)) return 'Panel de asesorías'
  return best?.label ?? 'Gestión'
}

/** Layout del área de gestión (biblioteca, facilitador, administrador): sidebar + contenido. */
export function ManagementLayout() {
  const { user, role, signOut } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const koha = useKoha()
  const section = currentSection(pathname)

  // Menú móvil abierto: Esc lo cierra y la página de fondo no se desplaza.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey) }
  }, [open])

  // Al cambiar de ruta se cierra el menú móvil (también con atrás/adelante del navegador).
  useEffect(() => setOpen(false), [pathname])

  const groups = managementNav
    .map((g) => ({
      ...g,
      items: g.items
        .filter((i) => canSee(i, user))
        .map((i) => (i.children ? { ...i, children: i.children.filter((c) => canSee(c, user)) } : i)),
    }))
    .filter((g) => g.items.length > 0)

  const sidebar = (
    <div className="flex h-full flex-col bg-white">
      <div aria-hidden className="h-1 shrink-0 bg-gradient-to-r from-brand-700 via-brand-500 to-lime" />
      <div className="flex items-center gap-3 px-5 py-5">
        <LogoFull className="h-9" />
        <p className="border-l border-line pl-3 text-sm font-extrabold leading-tight text-brand-700">BiblioUPC<span className="block text-xs font-semibold text-ink-soft">Gestión</span></p>
        <button type="button" aria-label="Cerrar menú" onClick={() => setOpen(false)} className="ml-auto grid size-9 place-items-center rounded-xl text-ink-soft hover:bg-tint lg:hidden">
          <Icon name="x" />
        </button>
      </div>
      {/* En pantallas pequeñas el selector de rol de demostración no cabe en la cabecera: se muestra aquí. */}
      <RoleSwitcher className="mx-5 mb-3 block sm:hidden" />
      <nav aria-label="Gestión" className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
        {groups.map((g) => (
          <div key={g.title}>
            <p className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-ink-soft">{g.title}</p>
            <ul className="space-y-1">
              {g.items.map((i) =>
                i.children ? (
                  <SidebarGroup key={i.label} item={i} onNavigate={() => setOpen(false)} />
                ) : (
                  <li key={i.to}>
                    <NavLink
                      to={i.to}
                      end={i.to === '/biblioteca' || i.to === '/facilitador'}
                      onClick={() => setOpen(false)}
                      className={({ isActive }) => cn('flex items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors', i.to === '/biblioteca' ? 'py-3' : 'py-2.5', isActive ? 'bg-brand-700 text-white' : 'text-ink-soft hover:bg-tint')}
                    >
                      <Icon name={i.icon} />
                      {i.label}
                    </NavLink>
                  </li>
                ),
              )}
            </ul>
          </div>
        ))}
        {koha.staffUrl && (
          <a href={koha.staffUrl} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-soft hover:bg-tint">
            <Icon name="library" /> Koha (personal) <Icon name="external-link" size={14} className="ml-auto" />
          </a>
        )}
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
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menú de gestión">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[min(18rem,85vw)] shadow-2xl">{sidebar}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-t-4 border-t-espacios border-b border-b-line bg-white/95 px-4 py-2.5 backdrop-blur sm:px-6 sm:py-3">
          <button type="button" aria-label="Abrir menú" aria-expanded={open} onClick={() => setOpen(true)} className="grid size-10 shrink-0 place-items-center rounded-xl bg-tint lg:hidden">
            <Icon name="menu" />
          </button>
          {/* Sin sidebar visible, la cabecera dice dónde se está. */}
          <p className="min-w-0 leading-tight lg:hidden">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-brand-700">BiblioUPC · Gestión</span>
            <span className="block truncate text-sm font-bold text-ink">{section}</span>
          </p>
          <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
            <RoleSwitcher className="hidden sm:block" />
            <NotificationBell />
            {user && (
              <Link to="/mi-espacio" aria-label="Ir a mi cuenta" className="flex items-center gap-2 rounded-xl p-1 hover:bg-tint">
                <span className="hidden text-right leading-tight sm:block">
                  <span className="block text-sm font-bold">{user.name}</span>
                  <span className="block text-xs text-ink-soft">{roleLabels[role]}</span>
                </span>
                <Avatar name={user.name} photo={user.photo} />
              </Link>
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
