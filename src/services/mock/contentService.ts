import type { IContentService } from '../contracts'
import { mockServices } from '@/mocks/services'
import { mockSelfArchiveGuide } from '@/mocks/resources'
import { externalLinks } from '@/config/externalLinks'
import { clone, delay, nextId } from '@/utils/misc'
import { db } from './db'
import type { HomePhoto, LibraryGuide, ManagedService, ServiceCategoryOption } from '@/types'

// Administración del portal en la demostración: datos en memoria que se reinician al recargar.
const categories: ServiceCategoryOption[] = [
  { id: '1', name: 'Préstamos', slug: 'prestamos' },
  { id: '2', name: 'Espacios', slug: 'espacios' },
  { id: '3', name: 'Repositorio', slug: 'repositorio' },
  { id: '4', name: 'Asesorías', slug: 'asesorias' },
  { id: '5', name: 'Capacitaciones', slug: 'capacitaciones' },
]
const categoryOf: Record<string, string> = { 'prestamo-virtualteca': '1', prestamo: '1', 'reserva-de-espacios': '2', 'repositorio-institucional': '3', asesorias: '4', capacitaciones: '5' }
let managedServices: ManagedService[] = mockServices.map((s) => ({
  slug: s.id,
  categoryId: categoryOf[s.id] ?? '1',
  categoryName: categories.find((c) => c.id === (categoryOf[s.id] ?? '1'))!.name,
  name: s.name,
  summary: s.description,
  description: s.description,
  audience: s.audience,
  howTo: s.howTo,
  schedule: s.schedule,
  accessUrl: s.to,
  requiresLogin: !!s.requiresLogin,
  published: true,
  active: s.available !== false,
}))
let guides: LibraryGuide[] = [
  { id: 'g1', title: 'Cómo citar en APA 7 (ejemplo)', description: 'Guía rápida de citas y referencias.', body: '1. Cita en el texto con autor y año.\n2. Arma la lista de referencias en orden alfabético.', link: '', file: null, campus: '', published: true, updatedAt: new Date().toISOString() },
]
let photos: HomePhoto[] = []
const readFile = (file: File) => new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(file) })

export const contentService: IContentService = {
  async listServices() {
    await delay(150)
    return clone(mockServices)
  },
  async listContents() {
    await delay()
    return clone([...db.contents].sort((a, b) => a.order - b.order))
  },
  async listPublished() {
    await delay(150)
    const now = new Date().toISOString()
    return clone(db.contents.filter((c) => c.status === 'Publicado' && (!c.publishedAt || c.publishedAt <= now)).sort((a, b) => a.order - b.order))
  },
  async moveContent(id, direction) {
    await delay(150)
    const list = [...db.contents].sort((a, b) => a.order - b.order)
    const i = list.findIndex((c) => c.id === id)
    const j = direction === 'up' ? i - 1 : i + 1
    if (i < 0 || j < 0 || j >= list.length) return
    ;[list[i].order, list[j].order] = [list[j].order, list[i].order]
  },
  async saveContent(item) {
    await delay()
    const now = new Date().toISOString().slice(0, 10)
    if (item.id) {
      const existing = db.contents.find((c) => c.id === item.id)
      if (!existing) throw new Error('Contenido no encontrado')
      Object.assign(existing, item, { updatedAt: now })
      return clone(existing)
    }
    const created = {
      id: nextId('c'),
      type: 'Informativo' as const,
      status: 'Borrador' as const,
      location: 'Sección Servicios',
      body: '',
      order: db.contents.length + 1,
      ...item,
      updatedAt: now,
    }
    db.contents.push(created)
    return clone(created)
  },
  async setContentStatus(id, status) {
    await delay(200)
    const c = db.contents.find((x) => x.id === id)
    if (!c) throw new Error('Contenido no encontrado')
    c.status = status
    return clone(c)
  },
  async removeContent(id) {
    await delay(200)
    db.contents = db.contents.filter((c) => c.id !== id)
  },
  async listManagedServices() {
    await delay()
    return clone(managedServices)
  },
  async listServiceCategories() {
    await delay(100)
    return clone(categories)
  },
  async saveService(s, originalSlug) {
    await delay()
    if (managedServices.some((x) => x.slug === s.slug && x.slug !== originalSlug)) throw new Error('Slug: ya existe un servicio con ese identificador.')
    const saved = { ...s, categoryName: categories.find((c) => c.id === s.categoryId)?.name ?? '' }
    managedServices = originalSlug ? managedServices.map((x) => (x.slug === originalSlug ? saved : x)) : [...managedServices, saved]
    return clone(saved)
  },
  async listGuides() {
    await delay(150)
    return clone(guides.filter((g) => g.published))
  },
  async listManagedGuides() {
    await delay()
    return clone(guides)
  },
  async saveGuide(g) {
    await delay()
    const old = guides.find((x) => x.id === g.id)
    const file = g.file ? { url: await readFile(g.file), name: g.file.name, size: g.file.size } : g.file === null ? null : (old?.file ?? null)
    if (!g.body.trim() && !g.link.trim() && !file) throw new Error('La guía necesita el texto, un enlace o un PDF.')
    const saved: LibraryGuide = { id: g.id ?? nextId('g'), title: g.title, description: g.description, body: g.body, link: g.link, campus: g.campus, published: g.published, file, updatedAt: new Date().toISOString() }
    guides = old ? guides.map((x) => (x.id === saved.id ? saved : x)) : [...guides, saved]
    return clone(saved)
  },
  async removeGuide(id) {
    await delay(150)
    guides = guides.filter((g) => g.id !== id)
  },
  async listHomePhotos() {
    await delay(100)
    return clone(photos.filter((p) => p.published).sort((a, b) => a.order - b.order))
  },
  async listManagedHomePhotos() {
    await delay()
    return clone([...photos].sort((a, b) => a.order - b.order))
  },
  async saveHomePhoto(p) {
    await delay()
    const old = photos.find((x) => x.id === p.id)
    if (p.published && !old?.published && photos.filter((x) => x.published).length >= 5) throw new Error('Ya hay 5 fotos publicadas; oculta una antes de publicar otra.')
    const saved: HomePhoto = { id: p.id ?? nextId('hp'), image: p.image || old?.image || '', description: p.description, published: p.published, order: old?.order ?? photos.length }
    photos = old ? photos.map((x) => (x.id === saved.id ? saved : x)) : [...photos, saved]
    return clone(saved)
  },
  async removeHomePhoto(id) {
    await delay(150)
    photos = photos.filter((p) => p.id !== id)
  },
  async reorderHomePhotos(ids) {
    await delay(150)
    photos = photos.map((p) => ({ ...p, order: ids.indexOf(p.id) }))
  },
  async getPage() {
    await delay(150)
    return null
  },
  async getSelfArchive() {
    await delay(200)
    return { guide: clone(mockSelfArchiveGuide), repositoryUrl: externalLinks.repository }
  },
  async getRepositoryStatus() {
    await delay(300)
    return { available: true, url: externalLinks.repository }
  },
  async getKohaStatus() {
    await delay(300)
    return { available: true, url: externalLinks.koha }
  },
}
