import type { Page, PageQuery } from '../contracts'

/** Corta una lista en memoria igual que lo haría el backend. */
export const paginate = <T>(items: T[], query: PageQuery): Page<T> => ({
  items: items.slice((query.page - 1) * query.pageSize, query.page * query.pageSize),
  count: items.length,
})

/** ¿`search` aparece en alguno de los textos? Sin búsqueda, todo coincide. */
export const matches = (search: string | undefined, ...texts: (string | undefined)[]) => !search || texts.join(' ').toLowerCase().includes(search.toLowerCase())
