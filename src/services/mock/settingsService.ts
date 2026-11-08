import type { ISettingsService } from '../contracts'
import { clone, delay, nextId } from '@/utils/misc'
import { emailEventLabels, emailServiceLabels } from '@/config/emailTemplates'
import { db } from './db'
import { matches, paginate } from './paginate'

export const settingsService: ISettingsService = {
  async get() {
    await delay(200)
    return clone(db.settings)
  },
  async save(settings) {
    await delay(500)
    db.settings = clone(settings)
    return clone(db.settings)
  },
  async listTemplates() {
    await delay(200)
    return clone(db.templates)
  },
  async listTemplatesPage(query) {
    await delay(200)
    return clone(paginate(db.templates.filter((t) => matches(query.search, t.name, t.subject, t.body, emailEventLabels[t.event], emailServiceLabels[t.service])), query))
  },
  async saveTemplate(item) {
    await delay()
    if (db.templates.some((t) => t.id !== item.id && t.name.trim().toLowerCase() === item.name.trim().toLowerCase())) throw new Error('Ya existe una plantilla con este nombre.')
    if (db.templates.some((t) => t.id !== item.id && t.event === item.event && t.service === item.service)) {
      throw new Error('Ya existe una plantilla para este evento y tipo de solicitud; edítala en lugar de crear otra.')
    }
    const found = item.id ? db.templates.find((t) => t.id === item.id) : undefined
    if (found) {
      Object.assign(found, item)
      return clone(found)
    }
    const created = { id: nextId('t'), active: true, ...item }
    db.templates.push(created)
    return clone(created)
  },
  async removeTemplate(id) {
    await delay()
    db.templates = db.templates.filter((t) => t.id !== id)
  },
}
