import type { IUsersService } from '../contracts'
import type { ExtraPermission } from '@/types'
import { ApiError, http } from './http'
import { toUser, type BackendUser } from './roleMapping'

export const usersService: IUsersService = {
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

  async pendingPage(query) {
    const { items, count } = await http.page<BackendUser>('/users/pending/', query)
    return { items: items.map((u) => toUser(u)), count }
  },

  async approve(userId) {
    await http.post(`/users/${userId}/approve/`)
  },

  async setRole(userId, role) {
    if (role === 'administrador') throw new ApiError('El administrador no se asigna desde la app.', 400)
    return toUser(await http.put<BackendUser>(`/users/${userId}/staff-role/`, {
      role: role === 'estudiante' ? 'ninguno' : role,
    }))
  },
}
