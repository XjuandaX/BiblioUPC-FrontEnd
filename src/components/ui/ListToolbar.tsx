import type { ReactNode } from 'react'
import { Icon } from './Icon'

interface Props {
  search: string
  onSearch: (v: string) => void
  placeholder?: string
  /** Controles de filtro (selects, chips…). Se muestran centrados bajo la búsqueda. */
  children?: ReactNode
}

/** Barra de búsqueda centrada y, debajo, los filtros centrados. */
export function ListToolbar({ search, onSearch, placeholder = 'Buscar…', children }: Props) {
  return (
    <div className="mx-auto mb-5 flex w-full max-w-3xl flex-col items-center gap-3 px-2 pt-2">
      <label className="relative block w-full max-w-xl">
        <span className="sr-only">Buscar</span>
        <Icon name="search" size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-soft" />
        <input
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder={placeholder}
          className="h-11 w-full rounded-xl border border-line-strong bg-tint/60 pl-10 pr-3 text-sm placeholder:text-slate-400 focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-600/20"
        />
      </label>
      {children && <div className="flex w-full flex-wrap items-center justify-center gap-2">{children}</div>}
    </div>
  )
}

/** Select compacto con etiqueta accesible para usar dentro de ListToolbar. */
export function FilterSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <label className="min-w-[45%] flex-1 sm:min-w-0 sm:flex-none">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full rounded-lg border border-line-strong bg-white px-3 text-sm font-semibold text-ink-soft sm:h-9 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </label>
  )
}
