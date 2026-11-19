import type { IUsersService } from '../contracts'
import { clone, delay } from '@/utils/misc'
import { db } from './db'
import { matches, paginate } from './paginate'

const find = (id: string) => {
  const u = db.users.find((x) => x.id === id)
  if (!u) throw new Error('Usuario no encontrado')
  return u
}

export const usersService: IUsersService = {
  async list(options) {
    await delay()
    return clone(db.users.filter((u) => !options?.role || u.role === options.role))
  },
  async listPage(query) {
    await delay(200)
    return clone(paginate(db.users.filter((u) => (!query.role || u.role === query.role) && matches(query.search, u.name, u.email)), query))
  },
  async setActive(userId, active) {
    await delay()
    const u = find(userId)
    u.active = active
    return clone(u)
  },
  async setRole(userId, role, areas = []) {
    await delay()
    const u = find(userId)
    u.role = role
    u.areas = role === 'facilitador' || role === 'gestor_espacios' ? areas : []
    return clone(u)
  },
}
