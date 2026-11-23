/**
 * Único lugar donde se definen las URLs de plataformas externas.
 * Si cambian, se modifican aquí y se actualiza toda la aplicación.
 */
export const externalLinks = {
  /** Sitio oficial de la Universidad (franja superior del portal). */
  university: 'https://www.unicesar.edu.co/',
  repository: 'http://repositorio.unicesar.edu.co/home',
  /** Vortal académico de la Universidad (notas, matrícula y trámites académicos). */
  vortal: 'https://vortal.unicesar.edu.co/unicesar/hermesoft/vortal/iniciarSesion.jsp',
  /** Descarga del aplicativo Android de BiblioUPC (el mismo enlace del código QR de `public/qr-app-android.png`). */
  androidApp: 'https://expo.dev/accounts/biblioupc/projects/biblioteca-upc-movil/builds/3d0ca792-2f5b-473a-9ee5-427eef3132cd',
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
