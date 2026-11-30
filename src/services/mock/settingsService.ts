import type { ISettingsService } from '../contracts'
import { clone, delay, nextId } from '@/utils/misc'
import { emailEventLabels, emailServiceLabels } from '@/config/emailTemplates'
import { db } from './db'
import { matches, paginate } from './paginate'

export const settingsService: ISettingsService = {
  async rules() {
    const { minNoticeDays, minHoursToCancel, limits } = db.settings
    return { min_notice_days: minNoticeDays, cancel_min_hours: minHoursToCancel, tablet_loan_hours: limits.tabletLoanHours,
      tablet_max_loan_hours: limits.tabletMaxLoanHours, tablet_max_days_ahead: limits.tabletMaxDaysAhead, tablet_pickup_minutes: limits.tabletPickupMinutes }
  },
  async get() {
    await delay(200)
    return clone(db.settings)
  },
  async save(settings) {
    await delay(500)
    db.settings = clone(settings)
    return clone(db.settings)
  },
  async listHolidays(from, to) {
    await delay(150)
    return clone(db.settings.holidays.filter((h) => h.date >= from && h.date <= to))
  },
  async addHoliday(holiday) {
    await delay(100)
    if (db.settings.holidays.some((h) => h.date === holiday.date)) throw new Error('Ya hay un festivo registrado en esta fecha.')
    const created = { id: nextId('h'), date: holiday.date, name: holiday.name.trim() }
    db.settings.holidays = [...db.settings.holidays, created].sort((a, b) => a.date.localeCompare(b.date))
    return clone(created)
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
