/**
 * Único lugar donde se definen las URLs de plataformas externas.
 * Si cambian, se modifican aquí y se actualiza toda la aplicación.
 */
export const externalLinks = {
  repository: 'http://repositorio.unicesar.edu.co/home',
  /** Respaldo: la URL vigente la entrega el backend (`/portal/koha-opac/`, ver `hooks/useKoha.ts`). */
  koha: 'https://koha.unicesar.edu.co/cgi-bin/koha/opac-main.pl',
} as const

/** Redes sociales oficiales de la Universidad Popular del Cesar (pie de página). */
export const socialLinks = [
  { id: 'facebook', label: 'Facebook', url: 'https://www.facebook.com/unipopularcesar/' },
  { id: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/unicesaroficial/' },
  { id: 'youtube', label: 'YouTube', url: 'https://www.youtube.com/channel/UCYxOBqLXk1z33Q8u1iX50Lg?view_as=subscriber' },
] as const

export type SocialNetwork = (typeof socialLinks)[number]['id']

export type ExternalLinkKey = keyof typeof externalLinks

/**
 * Búsqueda en el OPAC de Koha (ruta estándar `/cgi-bin/koha/opac-search.pl`) en el servidor de `base`
 * (la URL que entrega el backend o, si no la hay, la configurada aquí).
 */
export const kohaSearchUrl = (query: string, base: string = externalLinks.koha) => {
  const url = new URL('/cgi-bin/koha/opac-search.pl', base)
  if (query.trim()) url.searchParams.set('q', query.trim())
  return url.toString()
}
