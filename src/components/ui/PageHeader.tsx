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

export function PageHeader({ title, description, crumbs, actions, badge }: { title: ReactNode; description?: string; crumbs?: Crumb[]; actions?: ReactNode; badge?: ReactNode }) {
  return (
    <header className="mb-6 animate-slide-up">
      {crumbs && <Breadcrumbs items={crumbs} />}
      {badge}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl">
          <h1 className="font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
          {description && <p className="mt-2 text-base text-ink-soft">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  )
}
