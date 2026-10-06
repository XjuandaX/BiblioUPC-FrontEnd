import type { ISettingsService } from '../contracts'
import { clone, delay } from '@/utils/misc'
import { db } from './db'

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
}
