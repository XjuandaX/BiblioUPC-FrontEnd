import { useEffect, useState } from 'react'
import { Icon } from './Icon'
import { cn } from '@/utils/misc'

export const PAGE_SIZE = 10

/** Pagina una lista; vuelve a la página 1 cuando cambian los filtros (cambia `resetKey`). */
export function usePagination<T>(items: T[], resetKey: unknown, pageSize = PAGE_SIZE) {
  const [page, setPage] = useState(1)
  const pages = Math.max(1, Math.ceil(items.length / pageSize))
  useEffect(() => setPage(1), [resetKey])
  const current = Math.min(page, pages)
  return { page: current, pages, setPage, slice: items.slice((current - 1) * pageSize, current * pageSize), total: items.length, pageSize }
}

interface Props {
  page: number
  pages: number
  total: number
  pageSize?: number
  onChange: (page: number) => void
}

/**
 * Anterior · números · Siguiente. Muestra la página actual con su vecina anterior y siguiente:
 * en la primera página solo "1 2"; en la última, solo las dos últimas.
 */
export function Pagination({ page, pages, total, pageSize = PAGE_SIZE, onChange }: Props) {
  if (total === 0) return null
  const from = (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, total)
  const numbers = [page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages)
  const btn = 'inline-flex h-9 min-w-9 items-center justify-center whitespace-nowrap rounded-lg px-2.5 text-sm font-semibold transition-colors'

  return (
    <nav aria-label="Paginación" className="flex flex-wrap items-center justify-between gap-3 px-2 pb-2 pt-4 text-sm text-ink-soft">
      <p>Mostrando {from}–{to} de {total}</p>
      <div className="flex items-center gap-1.5">
        <button type="button" disabled={page === 1} onClick={() => onChange(page - 1)} className={cn(btn, 'gap-1 bg-tint hover:bg-brand-100 disabled:opacity-40')}>
          <Icon name="chevron-left" size={16} /> <span className="hidden sm:inline">Anterior</span>
        </button>
        {numbers.map((n) => (
          <button key={n} type="button" aria-current={n === page ? 'page' : undefined} onClick={() => onChange(n)} className={cn(btn, n === page ? 'bg-brand-700 text-white' : 'bg-tint hover:bg-brand-100')}>
            {n}
          </button>
        ))}
        <button type="button" disabled={page === pages} onClick={() => onChange(page + 1)} className={cn(btn, 'gap-1 bg-tint hover:bg-brand-100 disabled:opacity-40')}>
          <span className="hidden sm:inline">Siguiente</span> <Icon name="chevron-right" size={16} />
        </button>
      </div>
    </nav>
  )
}
