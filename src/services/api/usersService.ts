import type { IUsersService } from '../contracts'
import { ApiError, http } from './http'
import type { RegistrationRequest } from '@/types'
import { REMOVABLE_BACKEND_ROLES, roleCodeOf, toBackendRole, toUser, type BackendUser } from './roleMapping'
import { notAvailable } from './authService'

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
  async list(options) {
    const users = await http.all<BackendUser>('/users/', { role: options?.role })
    return users.map((u) => toUser(u))
  },

  async listPage({ role, ...query }) {
    const { items, count } = await http.page<BackendUser>('/users/', query, { role })
    return { items: items.map((u) => toUser(u)), count }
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
