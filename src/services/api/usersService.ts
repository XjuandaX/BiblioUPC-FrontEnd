import type { IUsersService } from '../contracts'
import { ApiError, http } from './http'
import { MANAGED_BACKEND_ROLES, toBackendRoles, toUser, type BackendUser } from './roleMapping'

interface BackendRole {
  id: number
  name: string
}
interface BackendUserRole {
  role: BackendRole
}

export const usersService: IUsersService = {
  async list() {
    const users = await http.all<BackendUser>('/users/')
    return users.map((u) => toUser(u))
  },

  async setRole(userId, role, areas = []) {
    const wanted = toBackendRoles(role, areas)
    const [allRoles, current] = await Promise.all([http.all<BackendRole>('/roles/'), http.get<BackendUserRole[]>(`/users/${userId}/roles/`)])
    const idByName = new Map(allRoles.map((r) => [r.name, r.id]))
    const have = new Map(current.map((ur) => [ur.role.name, ur.role.id]))

    const missing = wanted.filter((n) => !idByName.has(n))
    if (missing.length) throw new ApiError(`El backend no tiene el rol: ${missing.join(', ')}.`, 400)

    // Primero se asignan los nuevos y después se retiran los que sobran (solo roles administrados por el frontend).
    for (const name of wanted.filter((n) => !have.has(n))) {
      await http.post(`/users/${userId}/roles/`, { role: idByName.get(name) })
    }
    for (const [name, id] of have) {
      if (MANAGED_BACKEND_ROLES.includes(name) && !wanted.includes(name)) await http.delete(`/users/${userId}/roles/${id}/`)
    }

    const refreshed = (await usersService.list()).find((u) => u.id === userId)
    if (!refreshed) throw new ApiError('Usuario no encontrado.', 404)
    return refreshed
  },

  async setActive() {
    throw new ApiError('El backend aún no permite activar o desactivar usuarios.', 501)
  },
}
