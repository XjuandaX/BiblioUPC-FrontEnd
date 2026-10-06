import type { ITabletsService } from '../contracts'
import { clone, delay, nextId } from '@/utils/misc'
import { db } from './db'

export const tabletsService: ITabletsService = {
  async list() {
    await delay(200)
    return clone(db.tablets)
  },
  async save(tablet) {
    await delay()
    if (tablet.id) {
      const existing = db.tablets.find((t) => t.id === tablet.id)
      if (!existing) throw new Error('Tablet no encontrada')
      Object.assign(existing, tablet)
      return clone(existing)
    }
    if (db.tablets.some((t) => t.code === tablet.code)) throw new Error('Ya existe una tablet con ese código interno.')
    const created = { id: nextId('tb'), serial: '', model: '', accessories: [], status: 'Disponible' as const, ...tablet }
    db.tablets.push(created)
    return clone(created)
  },
  async setStatus(id, status) {
    await delay(200)
    const t = db.tablets.find((x) => x.id === id)
    if (!t) throw new Error('Tablet no encontrada')
    t.status = status
    return clone(t)
  },
}
