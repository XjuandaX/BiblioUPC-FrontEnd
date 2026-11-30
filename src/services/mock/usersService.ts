import type { IUsersService } from '../contracts'
import type { ExtraPermission } from '@/types'
import { clone, delay } from '@/utils/misc'
import { db } from './db'
import { matches, paginate } from './paginate'

const find = (id: string) => {
  const u = db.users.find((x) => x.id === id)
  if (!u) throw new Error('Usuario no encontrado')
  return u
}

// Permisos adicionales de la demostración, por usuario.
const extra = new Map<string, ExtraPermission[]>()

export const usersService: IUsersService = {
  async lookup(search) {
    const term = search.trim().toLowerCase()
    return db.users.filter((u) => u.active && [u.name, u.email, u.institutionalId].some((v) => v?.toLowerCase().includes(term)))
  },
  async getExtraPermissions(userId) {
    await delay(100)
    return [...(extra.get(userId) ?? [])]
  },
  async setExtraPermissions(userId, permissions) {
    await delay()
    const user = db.users.find((u) => u.id === userId)
    if (permissions.length && (!user || user.role === 'estudiante')) throw new Error('Los permisos adicionales solo se dan a quien tiene al menos un rol.')
    extra.set(userId, [...new Set(permissions)])
    return [...(extra.get(userId) ?? [])]
  },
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
