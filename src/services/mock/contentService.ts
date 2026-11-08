import type { IContentService } from '../contracts'
import { mockServices } from '@/mocks/services'
import { mockSelfArchiveGuide } from '@/mocks/resources'
import { externalLinks } from '@/config/externalLinks'
import { clone, delay, nextId } from '@/utils/misc'
import { db } from './db'

export const contentService: IContentService = {
  async listServices() {
    await delay(150)
    return clone(mockServices)
  },
  async listResources() {
    await delay(300)
    const order = (id: string) => db.resourceCategories.find((c) => c.id === id)?.order ?? 0
    return db.resources
      .filter((r) => r.active)
      .sort((a, b) => order(a.categoryId) - order(b.categoryId) || a.order - b.order)
      .map((r) => ({ id: r.id, title: r.name, category: r.categoryName, description: r.description, url: r.url, requiresLogin: false }))
  },
  async listResourceCategories() {
    await delay()
    return clone([...db.resourceCategories].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name)))
  },
  async saveResourceCategory(item) {
    await delay()
    const name = item.name.trim()
    if (db.resourceCategories.some((c) => c.id !== item.id && c.name.toLowerCase() === name.toLowerCase())) throw new Error('Ya existe una categoría con este nombre.')
    const found = item.id ? db.resourceCategories.find((c) => c.id === item.id) : undefined
    if (found) {
      Object.assign(found, { ...item, name })
      db.resources.filter((r) => r.categoryId === found.id).forEach((r) => (r.categoryName = name))
      return clone(found)
    }
    const created = { id: nextId('rc'), description: '', order: db.resourceCategories.length, ...item, name }
    db.resourceCategories.push(created)
    return clone(created)
  },
  async removeResourceCategory(id) {
    await delay()
    if (db.resources.some((r) => r.categoryId === id)) throw new Error('No se puede eliminar la categoría porque tiene recursos. Muévelos o elimínalos primero.')
    db.resourceCategories = db.resourceCategories.filter((c) => c.id !== id)
  },
  async listManagedResources() {
    await delay()
    return clone(db.resources)
  },
  async saveResource(item) {
    await delay()
    const categoryName = db.resourceCategories.find((c) => c.id === item.categoryId)?.name ?? ''
    const found = item.id ? db.resources.find((r) => r.id === item.id) : undefined
    if (found) {
      Object.assign(found, { ...item, categoryName })
      return clone(found)
    }
    const created = { id: nextId('r'), description: '', requiresLogin: false, active: true, order: db.resources.filter((r) => r.categoryId === item.categoryId).length, ...item, categoryName }
    db.resources.push(created)
    return clone(created)
  },
  async removeResource(id) {
    await delay()
    db.resources = db.resources.filter((r) => r.id !== id)
  },
  async listActivities() {
    await delay(150)
    return clone([...db.activities].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)))
  },
  async saveActivity(item) {
    await delay()
    if (item.id) {
      const existing = db.activities.find((a) => a.id === item.id)
      if (!existing) throw new Error('Actividad no encontrada')
      Object.assign(existing, item)
      return clone(existing)
    }
    const created = { id: nextId('a'), description: '', date: '', time: '09:00', place: 'Biblioteca', ...item }
    db.activities.push(created)
    return clone(created)
  },
  async removeActivity(id) {
    await delay(200)
    db.activities = db.activities.filter((a) => a.id !== id)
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
