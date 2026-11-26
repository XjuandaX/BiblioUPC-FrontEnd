import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from './Icon'

export interface Crumb { label: string; to?: string }

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Ruta de navegación" className="mb-3 flex flex-wrap items-center gap-1.5 text-xs text-ink-soft">
      {items.map((c, i) => (
        <span key={c.label} className="flex items-center gap-1.5">
          {i > 0 && <span aria-hidden="true">/</span>}
          {c.to ? (
            <Link to={c.to} className="inline-flex items-center gap-1 hover:text-brand-700">
              {i === 0 && <Icon name="home" size={12} />}
              {c.label}
            </Link>
          ) : (
            <span className="font-semibold text-brand-700" aria-current="page">{c.label}</span>
          )}
        </span>
      ))}
    </nav>
  )
}

/** `actionsEnd`: las acciones quedan a la derecha también cuando bajan a su propia línea (por defecto se alinean a la izquierda). */
export function PageHeader({ title, description, crumbs, actions, badge, actionsEnd }: { title: ReactNode; description?: string; crumbs?: Crumb[]; actions?: ReactNode; badge?: ReactNode; actionsEnd?: boolean }) {
  return (
    <header className="mb-5 sm:mb-6">
      {crumbs && <Breadcrumbs items={crumbs} />}
      {badge}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 max-w-3xl">
          <h1 className="break-words text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-4xl">{title}</h1>
          <span aria-hidden className="mt-3 block h-1 w-16 rounded-full bg-gradient-to-r from-brand-700 to-lime" />
          {description && <p className="mt-3 text-[0.9375rem] text-ink-soft sm:text-base">{description}</p>}
        </div>
        {actions && <div className={actionsEnd ? 'ml-auto flex flex-wrap justify-end gap-2' : 'flex flex-wrap gap-2'}>{actions}</div>}
      </div>
    </header>
  )
}
