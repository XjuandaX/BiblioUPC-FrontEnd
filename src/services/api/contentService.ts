import type { IContentService } from '../contracts'
import type { ContentItem, ContentStatus, ContentType, ManagedResource, ResourceCategory, ResourceResult, ServiceInfo, Tone } from '@/types'
import { mockImplementation } from '../mock'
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

const toServiceInfo = (s: BackendService, category: { name: string; slug: string }, detail?: BackendServiceDetail): ServiceInfo => ({
  id: s.slug,
  name: s.name,
  tag: tagOf(s, category),
  description: s.summary,
  audience: detail?.target_audience ?? '',
  howTo: detail?.request_method ?? '',
  schedule: detail?.schedule ?? '',
  to: s.access_url,
  available: s.is_available,
  requiresLogin: s.requires_authentication,
  ...(LOOK_BY_CATEGORY[category.slug] ?? { tone: 'brand' as Tone, icon: 'layout-grid' }),
})

/**
 * El fixture `portal_services` del backend no publica Capacitaciones, aunque el módulo existe (`/trainings/`).
 * Mientras el backend no agregue la categoría «capacitaciones» con un servicio cuyo `access_url` sea
 * `/capacitaciones`, el portal la completa con esta tarjeta (sin respaldo en el backend).
 */
const TRAINING_SERVICE: ServiceInfo = {
  id: 'capacitaciones',
  name: 'Capacitaciones',
  tag: 'Capacitaciones',
  description: 'Solicita una capacitación de la Biblioteca para tu grupo, curso, semillero o dependencia.',
  audience: 'Estudiantes, docentes y administrativos',
  howTo: 'Inicia sesión, elige la línea de formación, la modalidad, la fecha y el número de participantes.',
  schedule: 'Según la disponibilidad del equipo de la Biblioteca',
  to: '/capacitaciones',
  available: true,
  requiresLogin: true,
  ...LOOK_BY_CATEGORY.capacitaciones,
}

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

// ---------------------------------------------------------------- recursos académicos (HU-03)

interface BackendResource {
  id: number
  name: string
  description: string
  url: string | null
  requires_authentication: boolean
}
interface BackendResourceCategory {
  id: number
  name: string
  resources: BackendResource[]
}
interface BackendCategoryWrite {
  id: number
  name: string
  description: string
  order: number
}
interface BackendResourceWrite {
  id: number
  category: number
  category_name: string
  name: string
  description: string
  url: string
  requires_authentication: boolean
  is_active: boolean
  order: number
}

const toCategory = (c: BackendCategoryWrite): ResourceCategory => ({ id: String(c.id), name: c.name, description: c.description, order: c.order })
const toManagedResource = (r: BackendResourceWrite): ManagedResource => ({
  id: String(r.id),
  categoryId: String(r.category),
  categoryName: r.category_name,
  name: r.name,
  description: r.description,
  url: r.url,
  requiresLogin: r.requires_authentication,
  active: r.is_active,
  order: r.order,
})

export const contentService: IContentService = {
  async listServices() {
    // Sin servicios publicados el backend devuelve `categories` vacío: la página muestra el aviso (no hay ejemplos).
    const res = await http.get<{ categories: BackendServiceCategory[] }>('/portal/services/', { auth: false })
    const entries = res.categories.flatMap((c) => c.services.map((s) => ({ s, c })))
    const details = await Promise.all(
      entries.map(({ s }) => http.get<BackendServiceDetail>(`/portal/services/${s.slug}/`, { auth: false }).catch(() => undefined)),
    )
    const list = entries.map(({ s, c }, i) => toServiceInfo(s, c, details[i]))
    return list.length && !list.some((s) => s.to === '/capacitaciones') ? [TRAINING_SERVICE, ...list] : list
  },

  /** Sin recursos activos el backend devuelve `categories` vacío: la página muestra el aviso (no hay ejemplos). */
  async listResources() {
    const res = await http.get<{ categories: BackendResourceCategory[] }>('/portal/resources/')
    return res.categories.flatMap((c) =>
      c.resources.map<ResourceResult>((r) => ({
        id: `res-${r.id}`,
        title: r.name,
        category: c.name,
        description: r.description,
        url: r.url,
        // Con `requires_authentication` y sin sesión, el backend no entrega el enlace.
        requiresLogin: r.requires_authentication && !r.url,
      })),
    )
  },

  async listResourceCategories() {
    return (await http.all<BackendCategoryWrite>('/portal/manage/resource-categories/')).map(toCategory)
  },

  async saveResourceCategory(item) {
    const body = { name: item.name.trim(), description: item.description ?? '', order: item.order ?? 0 }
    const saved = item.id
      ? await http.patch<BackendCategoryWrite>(`/portal/manage/resource-categories/${item.id}/`, body)
      : await http.post<BackendCategoryWrite>('/portal/manage/resource-categories/', body)
    return toCategory(saved)
  },

  async removeResourceCategory(id) {
    await http.delete(`/portal/manage/resource-categories/${id}/`)
  },

  async listManagedResources() {
    return (await http.all<BackendResourceWrite>('/portal/manage/resources/')).map(toManagedResource)
  },

  async saveResource(item) {
    const body: Record<string, unknown> = { category: Number(item.categoryId), name: item.name.trim(), url: item.url.trim() }
    if (item.description !== undefined) body.description = item.description
    if (item.requiresLogin !== undefined) body.requires_authentication = item.requiresLogin
    if (item.active !== undefined) body.is_active = item.active
    if (item.order !== undefined) body.order = item.order
    const saved = item.id
      ? await http.patch<BackendResourceWrite>(`/portal/manage/resources/${item.id}/`, body)
      : await http.post<BackendResourceWrite>('/portal/manage/resources/', body)
    return toManagedResource(saved)
  },

  async removeResource(id) {
    await http.delete(`/portal/manage/resources/${id}/`)
  },

  // Las actividades aún no existen en el backend: siguen con datos de ejemplo.
  listActivities: () => mockImplementation.content.listActivities(),
  saveActivity: (item) => mockImplementation.content.saveActivity(item),
  removeActivity: (id) => mockImplementation.content.removeActivity(id),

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
    const r = await http.get<{ available: boolean; url: string | null; message: string | null }>('/portal/koha-opac/', { auth: false })
    return {
      available: r.available,
      url: r.url,
      message: r.message ?? (r.url ? undefined : 'El catálogo en línea (OPAC) aún no está configurado en el sistema.'),
    }
  },
}
