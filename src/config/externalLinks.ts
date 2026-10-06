/**
 * Único lugar donde se definen las URLs de plataformas externas.
 * Si cambian, se modifican aquí y se actualiza toda la aplicación.
 */
export const externalLinks = {
  repository: 'http://repositorio.unicesar.edu.co/home',
  koha: 'https://koha.unicesar.edu.co/cgi-bin/koha/opac-main.pl',
  /** Vortal institucional: destino provisional de los recursos académicos. */
  vortal: 'https://www.unicesar.edu.co',
} as const

export type ExternalLinkKey = keyof typeof externalLinks

/** Búsqueda en el OPAC de Koha (ruta estándar `opac-search.pl`), derivada de la URL base configurada. */
export const kohaSearchUrl = (query: string) => {
  const url = new URL('opac-search.pl', externalLinks.koha)
  if (query.trim()) url.searchParams.set('q', query.trim())
  return url.toString()
}
