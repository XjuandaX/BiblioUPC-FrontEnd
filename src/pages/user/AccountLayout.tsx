import { NavLink, Outlet } from 'react-router-dom'
import { accountNav, canSee } from '@/config/navigation'
import { useAuth } from '@/context/AuthContext'
import { roleLabels } from '@/config/roles'
import { PageHeader } from '@/components/ui/PageHeader'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/utils/misc'

/** Cabecera y pestañas del espacio personal (Mi cuenta). */
export default function AccountLayout() {
  const { user, role } = useAuth()
  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Mi cuenta' }]}
        title="Mi cuenta institucional"
        description="Centro integral de gestión de perfil, solicitudes y acceso a los servicios de la Biblioteca UPC."
        actions={
          <span className="rounded-full bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700">{user?.name} · {roleLabels[role]}</span>
        }
      />
      <nav aria-label="Mi cuenta" className="mb-6 flex gap-2 overflow-x-auto border-b border-line pb-3">
        {accountNav.filter((i) => canSee(i, user)).map((i) => (
          <NavLink key={i.to} to={i.to} end className={({ isActive }) => cn('flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold', isActive ? 'bg-brand-700 text-white' : 'text-ink-soft hover:bg-tint')}>
            <Icon name={i.icon} size={16} /> {i.label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </>
  )
}
