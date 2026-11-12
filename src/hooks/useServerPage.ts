import { useEffect, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { PAGE_SIZE } from '@/components/ui/Pagination'
import { ApiError } from '@/services/api/http'
import type { Page, PageQuery } from '@/services/contracts'

function useDebounced<T>(value: T, ms = 300) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), ms)
    return () => clearTimeout(timer)
  }, [value, ms])
  return debounced
}

interface Options {
  enabled?: boolean
  /** Filtro que acompaña a la búsqueda (pestaña, rol…): entra en la clave de caché y, al cambiar, vuelve a la página 1. */
  filter?: string
  refetchInterval?: number
}

/**
 * Tabla de 10 que pagina y busca en el servidor (`?page=N&page_size=10&search=`).
 * `key` es el prefijo de caché: las mutaciones que lo invalidan refrescan la tabla.
 */
export function useServerPage<T>(key: string, fetchPage: (query: PageQuery) => Promise<Page<T>>, search: string, { enabled = true, filter = '', refetchInterval }: Options = {}) {
  const term = useDebounced(search.trim())
  // La página pertenece a una búsqueda y a un filtro: al cambiar cualquiera se vuelve a la 1 sin pedir una página que ya no exista.
  const scope = `${filter}|${term}`
  const [position, setPosition] = useState({ page: 1, scope })
  const page = position.scope === scope ? position.page : 1
  const setPage = (next: number) => setPosition({ page: next, scope })

  const query = useQuery({
    queryKey: [key, 'page', page, term, filter],
    queryFn: () => fetchPage({ page, pageSize: PAGE_SIZE, search: term || undefined }),
    placeholderData: keepPreviousData,
    enabled,
    refetchInterval,
  })
  const total = query.data?.count ?? 0
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  // Al borrar el último registro de la última página, esa página deja de existir (el backend responde 404).
  const pastTheEnd = page > 1 && (page > pages || (query.error instanceof ApiError && query.error.status === 404))
  useEffect(() => {
    if (pastTheEnd) setPosition({ page: page - 1, scope })
  }, [pastTheEnd, page, scope])

  return { query, rows: query.data?.items ?? [], page, pages, total, setPage, term }
}
