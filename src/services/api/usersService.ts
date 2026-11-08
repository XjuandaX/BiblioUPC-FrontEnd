import type { IUsersService } from '../contracts'
import { ApiError, http } from './http'
import type { RegistrationRequest } from '@/types'
import { MANAGED_BACKEND_ROLES, toBackendRoles, toUser, type BackendUser } from './roleMapping'
import { notAvailable } from './authService'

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

  async listPage(query) {
    const { items, count } = await http.page<BackendUser>('/users/', query)
    return { items: items.map((u) => toUser(u)), count }
  },

  async setActive(userId, active) {
    return toUser(await http.patch<BackendUser>(`/users/${userId}/`, { is_active: active }))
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

  // Solicitudes de cuenta (estudiantes, docentes y administrativos). Endpoints propuestos al backend; aún no existen.
  async listRegistrationRequests() {
    try {
      return (await http.all<BackendRegistration>('/users/registration-requests/')).map(toRegistration)
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) throw notAvailable('La bandeja de solicitudes de cuenta')
      throw e
    }
  },

  async decideRegistration(id, approve, reason) {
    try {
      await http.post(`/users/registration-requests/${id}/${approve ? 'approve' : 'reject'}/`, approve ? {} : { reason: reason ?? '' })
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) throw notAvailable('Aprobar o rechazar solicitudes de cuenta')
      throw e
    }
  },
}

interface BackendRegistration {
  id: number
  first_name: string
  last_name: string
  email: string
  user_type: 'STUDENT' | 'TEACHER' | 'ADMINISTRATIVE'
  phone: string
  department?: string
  program?: string
  semester?: string
  /** URL absoluta de la imagen del carné (solo estudiantes). */
  student_card?: string | null
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  reason?: string
  created_at: string
}

const REGISTRATION_STATUS = { PENDING: 'Pendiente', APPROVED: 'Aprobada', REJECTED: 'Rechazada' } as const

const toRegistration = (r: BackendRegistration): RegistrationRequest => ({
  id: String(r.id),
  name: `${r.first_name} ${r.last_name}`.trim(),
  email: r.email,
  userType: r.user_type === 'STUDENT' ? 'Estudiante' : r.user_type === 'TEACHER' ? 'Docente' : 'Administrativo',
  phone: r.phone,
  faculty: r.department || undefined,
  program: r.program || undefined,
  semester: r.semester || undefined,
  studentCard: r.student_card || undefined,
  createdAt: r.created_at,
  status: REGISTRATION_STATUS[r.status] ?? 'Pendiente',
  reason: r.reason || undefined,
})
