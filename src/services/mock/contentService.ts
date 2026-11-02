import type { IContentService } from '../contracts'
import { mockServices } from '@/mocks/services'
import { mockResources, mockSelfArchiveGuide } from '@/mocks/resources'
import { externalLinks } from '@/config/externalLinks'
import { clone, delay, nextId } from '@/utils/misc'
import { db } from './db'

export const contentService: IContentService = {
  async listServices() {
    await delay(150)
    return clone(mockServices)
  },
  async searchResources(query, type) {
    await delay(400)
    const q = query.trim().toLowerCase()
    return clone(
      mockResources.filter(
        (r) =>
          (type === 'Todas' || r.type === type) &&
          (!q || `${r.title} ${r.author} ${r.description}`.toLowerCase().includes(q)),
      ),
    )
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
    return clone(db.contents.filter((c) => c.status === 'Publicado').sort((a, b) => a.order - b.order))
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
}
