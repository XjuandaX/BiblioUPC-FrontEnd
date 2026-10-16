import type { IUsersService } from '../contracts'
import { clone, delay } from '@/utils/misc'
import { db } from './db'

const find = (id: string) => {
  const u = db.users.find((x) => x.id === id)
  if (!u) throw new Error('Usuario no encontrado')
  return u
}

export const usersService: IUsersService = {
  async list() {
    await delay()
    return clone(db.users)
  },
  async setRole(userId, role, areas = []) {
    await delay()
    const u = find(userId)
    u.role = role
    u.areas = role === 'facilitador' ? areas : []
    return clone(u)
  },
  async setActive(userId, active) {
    await delay()
    const u = find(userId)
    u.active = active
    return clone(u)
  },
}
