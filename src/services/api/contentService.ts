import type { IContentService } from '../contracts'
import type { Campus, ContentItem, ContentStatus, ContentType, HomePhoto, LibraryGuide, ManagedService, ServiceInfo, Tone } from '@/types'
import { API_URL } from '@/config/env'
import { absoluteUrl } from './shared'
import { ApiError, http } from './http'

// ---------------------------------------------------------------- servicios del portal (HU-01)

interface BackendService {
  name: string
  slug: string
  summary: string
  is_available: boolean
  requires_authentication: boolean
  access_url: string
}
/** `GET /portal/services/<slug>/`: el listado no trae público, forma de solicitud ni horario. */
interface BackendServiceDetail extends BackendService {
  description: string
  target_audience: string
  request_method: string
  schedule: string
}
interface BackendServiceCategory {
  name: string
  slug: string
  services: BackendService[]
}

/**
 * Servicios que el portal ya no ofrece: la Hemeroteca dejó de prestarse y el Repositorio Institucional se consulta
 * desde Recursos. Se ocultan aunque el backend los siga publicando (ver docs/Pendientes_backend.md).
 */
const RETIRED_SERVICES = new Set(['hemeroteca', 'repositorio-institucional'])
const RETIRED_CATEGORIES = new Set(['repositorio'])
export const isRetiredService = (slug: string, categorySlug?: string) => RETIRED_SERVICES.has(slug) || (!!categorySlug && RETIRED_CATEGORIES.has(categorySlug))

const LOOK_BY_CATEGORY: Record<string, { tone: Tone; icon: string }> = {
  prestamos: { tone: 'orange', icon: 'tablet' },
  espacios: { tone: 'lime', icon: 'door-open' },
  repositorio: { tone: 'brand', icon: 'library' },
  asesorias: { tone: 'cyan', icon: 'headset' },
  capacitaciones: { tone: 'violet', icon: 'graduation-cap' },
}

// El nombre es el del backend (p. ej. "Préstamo Virtualteca"). Como ese nombre no dice que se trata de tablets,
// el servicio que lleva a /tablets se etiqueta "Préstamo de tablets" en lugar del nombre de la categoría.
const tagOf = (s: BackendService, category: { name: string }) => (s.access_url === '/tablets' ? 'Préstamo de tablets' : category.name)

/** Quita las marcas de borrador del backend ("[PENDIENTE: confirmar con la Biblioteca] …"): las fechas y horarios ya están confirmados. */
const clean = (text?: string | null) => (text ?? '').replace(/\[\s*PENDIENTE[^\]]*\]\s*/gi, '').trim()

const toServiceInfo = (s: BackendService, category: { name: string; slug: string }, detail?: BackendServiceDetail): ServiceInfo => ({
  id: s.slug,
  name: s.name,
  tag: tagOf(s, category),
  description: clean(s.summary),
  audience: clean(detail?.target_audience),
  howTo: clean(detail?.request_method),
  schedule: clean(detail?.schedule),
  to: s.access_url,
  available: s.is_available,
  requiresLogin: s.requires_authentication,
  ...(LOOK_BY_CATEGORY[category.slug] ?? { tone: 'brand' as Tone, icon: 'layout-grid' }),
})

// ---------------------------------------------------------------- contenidos (HU-04)

type BackendKind = 'NOTICE' | 'NEWS' | 'PAGE'
type BackendStatus = 'DRAFT' | 'PUBLISHED' | 'HIDDEN'

interface BackendContent {
  id?: number
  content_type: BackendKind
  title: string
  slug: string
  body: string
  status?: BackendStatus
  published_at?: string | null
  order?: number
  updated_at?: string
}

// El backend distingue Aviso / Noticia / Página; el frontend, Aviso / Informativo / Servicio.
const KIND_TO_BACKEND: Record<ContentType, BackendKind> = { Aviso: 'NOTICE', Informativo: 'NEWS', Servicio: 'PAGE' }
const KIND_FROM_BACKEND: Record<BackendKind, ContentType> = { NOTICE: 'Aviso', NEWS: 'Informativo', PAGE: 'Servicio' }
const STATUS_TO_BACKEND: Record<ContentStatus, BackendStatus> = { Publicado: 'PUBLISHED', Borrador: 'DRAFT', Oculto: 'HIDDEN' }
const STATUS_FROM_BACKEND: Record<BackendStatus, ContentStatus> = { PUBLISHED: 'Publicado', DRAFT: 'Borrador', HIDDEN: 'Oculto' }

const toContentItem = (c: BackendContent, index: number): ContentItem => ({
  id: String(c.id ?? c.slug),
  title: c.title,
  type: KIND_FROM_BACKEND[c.content_type],
  status: STATUS_FROM_BACKEND[c.status ?? 'PUBLISHED'],
  location: 'Portal',
  body: c.body,
  updatedAt: (c.updated_at ?? c.published_at ?? new Date().toISOString()).slice(0, 10),
  publishedAt: c.published_at ?? null,
  order: c.order ?? index,
})

const slugify = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120) || 'contenido'

const sortContents = (list: BackendContent[]) => [...list].sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || (a.id ?? 0) - (b.id ?? 0))

/** Los endpoints de detalle usan el slug; la interfaz trabaja con el id numérico. */
async function slugOf(id: string): Promise<string> {
  const found = (await http.all<BackendContent>('/portal/manage/contents/')).find((c) => String(c.id) === id)
  if (!found) throw new ApiError('Contenido no encontrado.', 404)
  return found.slug
}

// ---------------------------------------------------------------- administración del portal (2.1.0)

interface BackendServiceWrite {
  id: number
  category: number
  category_name: string
  name: string
  slug: string
  summary: string
  description: string
  target_audience: string
  request_method: string
  schedule: string
  access_url: string
  requires_authentication: boolean
  is_published: boolean
  is_active: boolean
}
const toManagedService = (s: BackendServiceWrite): ManagedService => ({
  slug: s.slug,
  categoryId: String(s.category),
  categoryName: s.category_name,
  name: s.name,
  summary: s.summary,
  description: s.description,
  audience: s.target_audience,
  howTo: s.request_method,
  schedule: s.schedule,
  accessUrl: s.access_url,
  requiresLogin: s.requires_authentication,
  published: s.is_published,
  active: s.is_active,
})

interface BackendGuide {
  id: number
  title: string
  description: string
  body: string
  link: string
  file: { url: string; name: string; size: number } | null
  campus: string
  is_published: boolean
  updated_at: string
}
const toGuide = (g: BackendGuide): LibraryGuide => ({
  id: String(g.id),
  title: g.title,
  description: g.description ?? '',
  body: g.body ?? '',
  link: g.link ?? '',
  file: g.file ? { ...g.file, url: absoluteUrl(g.file.url, API_URL ?? '') } : null,
  campus: (g.campus === 'VALLEDUPAR' || g.campus === 'AGUACHICA' ? g.campus : '') as Campus | '',
  published: g.is_published,
  updatedAt: g.updated_at,
})

interface BackendHomePhoto {
  id: number
  image: string
  description: string
  order: number
  is_published: boolean
}
const toHomePhoto = (p: BackendHomePhoto): HomePhoto => ({
  id: String(p.id),
  image: absoluteUrl(p.image, API_URL ?? ''),
  description: p.description,
  order: p.order,
  published: p.is_published,
})

export const contentService: IContentService = {
  async listServices() {
    // Sin servicios publicados el backend devuelve `categories` vacío: la página muestra el aviso (no hay ejemplos).
    const res = await http.get<{ categories: BackendServiceCategory[] }>('/portal/services/', { auth: false })
    const entries = res.categories.flatMap((c) => c.services.filter((s) => !isRetiredService(s.slug, c.slug)).map((s) => ({ s, c })))
    const details = await Promise.all(
      entries.map(({ s }) => http.get<BackendServiceDetail>(`/portal/services/${s.slug}/`, { auth: false }).catch(() => undefined)),
    )
    return entries.map(({ s, c }, i) => toServiceInfo(s, c, details[i]))
  },

  async listContents() {
    return sortContents(await http.all<BackendContent>('/portal/manage/contents/')).map(toContentItem)
  },

  async listPublished() {
    const list = await http.all<BackendContent>('/portal/contents/', undefined, false)
    return list.map((c, i) => toContentItem({ ...c, status: 'PUBLISHED' }, i))
  },

  async moveContent(id, direction) {
    const list = sortContents(await http.all<BackendContent>('/portal/manage/contents/'))
    const i = list.findIndex((c) => String(c.id) === id)
    const j = direction === 'up' ? i - 1 : i + 1
    if (i < 0 || j < 0 || j >= list.length) return
    ;[list[i], list[j]] = [list[j], list[i]]
    await http.post('/portal/manage/contents/reorder/', { items: list.map((c, order) => ({ id: c.id, order })) })
  },

  async saveContent(item) {
    const body: Record<string, unknown> = { title: item.title }
    if (item.type) body.content_type = KIND_TO_BACKEND[item.type]
    if (item.body !== undefined) body.body = item.body
    if (item.status) body.status = STATUS_TO_BACKEND[item.status]
    if (item.publishedAt !== undefined) body.published_at = item.publishedAt

    if (item.id) {
      const saved = await http.patch<BackendContent>(`/portal/manage/contents/${await slugOf(item.id)}/`, body)
      return toContentItem(saved, 0)
    }
    body.content_type ??= 'NEWS'
    body.status ??= 'DRAFT'
    body.slug = `${slugify(item.title)}-${Date.now().toString(36)}`
    return toContentItem(await http.post<BackendContent>('/portal/manage/contents/', body), 0)
  },

  async setContentStatus(id, status) {
    const slug = await slugOf(id)
    const action = status === 'Publicado' ? 'publish' : status === 'Oculto' ? 'hide' : null
    if (action) return toContentItem(await http.post<BackendContent>(`/portal/manage/contents/${slug}/${action}/`), 0)
    return toContentItem(await http.patch<BackendContent>(`/portal/manage/contents/${slug}/`, { status: 'DRAFT' }), 0)
  },

  async removeContent(id) {
    await http.delete(`/portal/manage/contents/${await slugOf(id)}/`)
  },

  // --- Servicios del portal: `/portal/manage/services/` (por slug) y sus categorías.
  async listManagedServices() {
    const list = await http.all<BackendServiceWrite>('/portal/manage/services/')
    // La Hemeroteca y el Repositorio Institucional ya no son servicios del portal.
    return list.filter((s) => !isRetiredService(s.slug)).map(toManagedService)
  },

  async listServiceCategories() {
    const list = await http.all<{ id: number; name: string; slug: string }>('/portal/manage/service-categories/')
    return list.filter((c) => !isRetiredService('', c.slug)).map((c) => ({ id: String(c.id), name: c.name, slug: c.slug }))
  },

  async saveService(s, originalSlug) {
    const body = {
      category: Number(s.categoryId),
      name: s.name.trim(),
      slug: s.slug.trim(),
      summary: s.summary.trim(),
      description: s.description.trim(),
      target_audience: s.audience.trim(),
      request_method: s.howTo.trim(),
      schedule: s.schedule.trim(),
      access_url: s.accessUrl.trim(),
      requires_authentication: s.requiresLogin,
      is_published: s.published,
      is_active: s.active,
    }
    const saved = originalSlug
      ? await http.patch<BackendServiceWrite>(`/portal/manage/services/${originalSlug}/`, body)
      : await http.post<BackendServiceWrite>('/portal/manage/services/', body)
    return toManagedService(saved)
  },

  // --- Guías de la biblioteca (HU-29)
  async listGuides() {
    return (await http.all<BackendGuide>('/portal/guides/', undefined, false)).map(toGuide)
  },

  async listManagedGuides() {
    return (await http.all<BackendGuide>('/portal/manage/guides/')).map(toGuide)
  },

  async saveGuide(g) {
    const fields: Record<string, string | boolean> = {
      title: g.title.trim(),
      description: g.description.trim(),
      body: g.body,
      link: g.link.trim(),
      campus: g.campus,
      is_published: g.published,
    }
    const path = g.id ? `/portal/manage/guides/${g.id}/` : '/portal/manage/guides/'
    const method = g.id ? 'PATCH' : 'POST'
    // Con un PDF nuevo va en multipart; sin él, JSON (`file: null` quita el PDF).
    if (g.file) {
      const form = new FormData()
      Object.entries(fields).forEach(([k, v]) => form.append(k, String(v)))
      form.append('file', g.file)
      return toGuide(await http.request<BackendGuide>(path, { method, body: form }))
    }
    return toGuide(await http.request<BackendGuide>(path, { method, body: g.file === null ? { ...fields, file: null } : fields }))
  },

  async removeGuide(id) {
    await http.delete(`/portal/manage/guides/${id}/`)
  },

  // --- Fotos de Inicio (#290)
  async listHomePhotos() {
    const res = await http.get<BackendHomePhoto[] | { results: BackendHomePhoto[] }>('/portal/home-photos/', { auth: false })
    return (Array.isArray(res) ? res : res.results).map(toHomePhoto).sort((a, b) => a.order - b.order)
  },

  async listManagedHomePhotos() {
    return (await http.all<BackendHomePhoto>('/portal/manage/home-photos/')).map(toHomePhoto).sort((a, b) => a.order - b.order)
  },

  async saveHomePhoto(p) {
    const path = p.id ? `/portal/manage/home-photos/${p.id}/` : '/portal/manage/home-photos/'
    const method = p.id ? 'PATCH' : 'POST'
    const fields = { description: p.description.trim(), is_published: p.published }
    if (p.image.startsWith('data:')) {
      const form = new FormData()
      form.append('description', fields.description)
      form.append('is_published', String(fields.is_published))
      const blob = await (await fetch(p.image)).blob()
      form.append('image', blob, `inicio.${blob.type.split('/')[1] || 'jpg'}`)
      return toHomePhoto(await http.request<BackendHomePhoto>(path, { method, body: form }))
    }
    return toHomePhoto(await http.request<BackendHomePhoto>(path, { method, body: fields }))
  },

  async removeHomePhoto(id) {
    await http.delete(`/portal/manage/home-photos/${id}/`)
  },

  async reorderHomePhotos(ids) {
    await http.post('/portal/manage/home-photos/reorder/', { items: ids.map((id, order) => ({ id: Number(id), order })) })
  },

  async getPage(slug) {
    try {
      const c = await http.get<BackendContent>(`/portal/contents/${slug}/`, { auth: false })
      return { title: c.title, body: clean(c.body) }
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return null
      throw e
    }
  },

  /** HU-11: la guía es el contenido `autoarchivo` (se publica desde Contenidos) y la URL el parámetro `repository-url`. */
  async getSelfArchive() {
    const r = await http.get<{ guide: { title: string; body: string; updated_at?: string } | null; repository_url: string | null; message: string | null }>('/portal/self-archive/', { auth: false })
    return {
      guide: r.guide ? { title: r.guide.title, body: r.guide.body, updatedAt: r.guide.updated_at } : null,
      repositoryUrl: r.repository_url,
      message: r.message ?? undefined,
    }
  },

  async getRepositoryStatus() {
    const r = await http.get<{ available: boolean; url: string | null; message: string | null }>('/portal/self-archive/repository-status/', { auth: false })
    return { available: r.available, url: r.url, message: r.message ?? undefined }
  },

  /** HU-02: el backend verifica en el momento si el OPAC responde (`KOHA_OPAC_URL` de su `.env`). */
  async getKohaStatus() {
    const r = await http.get<{ available: boolean; url: string | null; staff_url?: string | null; message: string | null }>('/portal/koha-opac/', { auth: false })
    return {
      available: r.available,
      url: r.url,
      staffUrl: r.staff_url ?? null,
      message: r.message ?? (r.url ? undefined : 'El catálogo en línea (OPAC) aún no está configurado en el sistema.'),
    }
  },
}
