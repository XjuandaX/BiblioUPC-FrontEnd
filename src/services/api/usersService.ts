import type { IUsersService } from '../contracts'
import type { ExtraPermission } from '@/types'
import { ApiError, http } from './http'
import { REMOVABLE_BACKEND_ROLES, roleCodeOf, toBackendRole, toUser, type BackendUser } from './roleMapping'

interface BackendRole {
  id: number
  name: string
  /** Identificador fijo del rol (plan de roles, R3). Mientras no exista, el rol se reconoce por su nombre. */
  code?: string | null
  permissions?: string[]
}
interface BackendUserRole {
  role: BackendRole
}

export const usersService: IUsersService = {
  async pendingPage(query) {
    try {
      const { items, count } = await http.page<BackendUser>('/users/pending/', query)
      return { items: items.map((u) => toUser(u)), count }
    } catch (error) {
      if (query.page === 1 && error instanceof ApiError && error.status === 404) {
        throw new Error('La bandeja de validación aún no está disponible en el servidor.')
      }
      throw error
    }
  },

  async approve(userId) {
    await http.post(`/users/${userId}/approve/`)
  },

  async lookup(search) {
    const people = await http.all<{ id: string; full_name: string; email: string }>('/users/lookup/', { search })
    return people.map((p) => ({ id: p.id, name: p.full_name, email: p.email }))
  },
  async list(options) {
    const users = await http.all<BackendUser>('/users/', { role: options?.role })
    return users.map((u) => toUser(u))
  },

  async listPage({ role, ...query }) {
    const { items, count } = await http.page<BackendUser>('/users/', query, { role })
    return { items: items.map((u) => toUser(u)), count }
  },

  async getExtraPermissions(userId) {
    return (await http.get<{ permissions: ExtraPermission[] }>(`/users/${userId}/permissions/`)).permissions
  },

  async setExtraPermissions(userId, permissions) {
    return (await http.put<{ permissions: ExtraPermission[] }>(`/users/${userId}/permissions/`, { permissions })).permissions
  },

  async setActive(userId, active) {
    return toUser(await http.patch<BackendUser>(`/users/${userId}/`, { is_active: active }))
  },

  /**
   * Deja al usuario con un solo rol del personal (facilitador o gestor de espacios) o sin rol (comunidad).
   * El administrador no se asigna ni se quita desde la app (lo nombra el comando `set_library_admin`).
   */
  async setRole(userId, role) {
    if (role === 'administrador') throw new ApiError('El administrador de la biblioteca no se asigna desde la app.', 400)
    const code = toBackendRole(role)
    const [allRoles, current] = await Promise.all([http.all<BackendRole>('/roles/'), http.get<BackendUserRole[]>(`/users/${userId}/roles/`)])
    if (current.some((ur) => roleCodeOf(ur.role) === 'administrador')) throw new ApiError('El rol del administrador de la biblioteca no se cambia desde la app.', 400)

    const wanted: BackendRole[] = []
    if (code) {
      const main = allRoles.find((r) => r.code === code) ?? allRoles.find((r) => roleCodeOf(r) === code && !['Personal autorizado'].includes(r.name))
      if (!main) throw new ApiError(`El backend no tiene el rol «${code === 'facilitador' ? 'Facilitador' : 'Gestor de espacios'}».`, 400)
      wanted.push(main)
      // Esquema anterior: el Facilitador aún no tiene `trainings.manage_requests`; se le suma «Personal autorizado».
      const legacy = allRoles.find((r) => r.name === 'Personal autorizado')
      if (code === 'facilitador' && legacy && !main.permissions?.includes('trainings.manage_requests')) wanted.push(legacy)
    }
    const wantedIds = new Set(wanted.map((r) => r.id))
    const have = new Set(current.map((ur) => ur.role.id))

    // Primero se asignan los nuevos y después se retiran los que sobran (solo roles del personal o anteriores).
    for (const r of wanted.filter((x) => !have.has(x.id))) await http.post(`/users/${userId}/roles/`, { role: r.id })
    for (const { role: r } of current) {
      const removable = REMOVABLE_BACKEND_ROLES.includes(r.code ?? '') || REMOVABLE_BACKEND_ROLES.includes(r.name)
      if (removable && !wantedIds.has(r.id)) await http.delete(`/users/${userId}/roles/${r.id}/`)
    }

    const refreshed = (await usersService.list()).find((u) => u.id === userId)
    if (!refreshed) throw new ApiError('Usuario no encontrado.', 404)
    return refreshed
  },
}
