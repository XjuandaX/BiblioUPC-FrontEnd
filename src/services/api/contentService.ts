import type { IContentService } from '../contracts'
import type { ContentItem, ContentStatus, ContentType, ResourceResult, ServiceInfo, Tone } from '@/types'
import { mockImplementation } from '../mock'
import { ApiError, http } from './http'

// ---------------------------------------------------------------- servicios del portal (HU-01)

interface BackendService {
  name: string
  slug: string
  summary: string
  description?: string
  target_audience?: string
  request_method?: string
  schedule?: string
  access_url: string
  category?: { name: string; slug: string }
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

// El fixture del backend nombra "Préstamo Virtualteca" al servicio de tablets; en el portal se muestra como "Préstamo de tablets".
// TODO (backend): renombrar el servicio en la base de datos y retirar este ajuste.
const displayName = (name: string) => (/virtualteca/i.test(name) ? 'Préstamo de tablets' : name)

const toServiceInfo = (s: BackendService, category: { name: string; slug: string }): ServiceInfo => ({
  id: s.slug,
  name: displayName(s.name),
  tag: category.name,
  description: s.summary,
  audience: s.target_audience ?? '',
  howTo: s.request_method ?? '',
  schedule: s.schedule ?? '',
  to: s.access_url || '/servicios',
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

export const contentService: IContentService = {
  async listServices() {
    const res = await http.get<{ categories: BackendServiceCategory[] }>('/portal/services/', { auth: false })
    const list = res.categories.flatMap((c) => c.services.map((s) => toServiceInfo(s, c)))
    // Si la Biblioteca aún no ha cargado servicios en el backend, se muestran los de ejemplo.
    return list.length ? list : mockImplementation.content.listServices()
  },

  async searchResources(query, type) {
    const res = await http.get<{ categories: BackendResourceCategory[] }>('/portal/resources/')
    const all: ResourceResult[] = res.categories.flatMap((c) =>
      c.resources.map((r) => ({
        id: `res-${r.id}`,
        title: r.name,
        author: c.name,
        type: 'Base de datos' as const,
        source: 'Recurso institucional',
        description: r.description,
        url: r.url,
        requiresLogin: r.requires_authentication && !r.url,
      })),
    )
    // Sin recursos cargados en el backend, se muestran resultados de ejemplo.
    if (all.length === 0) return mockImplementation.content.searchResources(query, type)
    const q = query.trim().toLowerCase()
    return all.filter((r) => (type === 'Todas' || type === 'Base de datos' || type === 'Recurso académico') && (!q || `${r.title} ${r.author} ${r.description}`.toLowerCase().includes(q)))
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
}
