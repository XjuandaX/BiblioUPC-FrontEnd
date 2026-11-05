import type { Area, Role, User } from '@/types'
import { facultyOf } from '@/config/academics'

/**
 * Traducción entre los roles del backend (RBAC) y el modelo del frontend (rol + áreas).
 *
 *   Backend                    →  Frontend
 *   Administrador (o superusuario) → administrador
 *   Facilitador                → facilitador · asesorías
 *   Personal autorizado        → facilitador · capacitaciones  (permiso trainings.manage_requests)
 *   Personal de espacios       → facilitador · espacios        (permiso spaces.manage_reservations)
 *   Responsable de préstamos   → facilitador · tablets
 *   Usuario / sin roles        → estudiante
 *
 * El área "actividades" aún no existe en el backend, por eso no se puede asignar desde la API.
 */
const AREAS_BY_BACKEND_ROLE: Record<string, Area[]> = {
  Facilitador: ['asesorias'],
  'Personal autorizado': ['capacitaciones'],
  'Personal de espacios': ['espacios'],
  'Responsable de préstamos': ['tablets'],
}

export function fromBackendRoles(names: string[], isSuperuser = false): { role: Role; areas: Area[] } {
  if (isSuperuser || names.includes('Administrador')) return { role: 'administrador', areas: [] }
  const areas = [...new Set(names.flatMap((n) => AREAS_BY_BACKEND_ROLE[n] ?? []))]
  return areas.length ? { role: 'facilitador', areas } : { role: 'estudiante', areas: [] }
}

/** Nombres de rol del backend que corresponden a lo que se quiere asignar en el frontend. */
export function toBackendRoles(role: Role, areas: Area[]): string[] {
  if (role === 'administrador') return ['Administrador']
  if (role !== 'facilitador') return []
  const names = new Set<string>()
  if (areas.includes('asesorias')) names.add('Facilitador')
  if (areas.includes('capacitaciones')) names.add('Personal autorizado')
  if (areas.includes('espacios')) names.add('Personal de espacios')
  if (areas.includes('tablets')) names.add('Responsable de préstamos')
  return [...names]
}

/** Roles que el frontend administra; el rol base "Usuario" nunca se toca. */
export const MANAGED_BACKEND_ROLES = ['Administrador', 'Facilitador', 'Personal autorizado', 'Personal de espacios', 'Responsable de préstamos']

export interface BackendUser {
  id: string
  email: string
  first_name: string
  last_name: string
  institutional_id?: string
  user_type?: string
  user_type_display?: string
  program?: string
  /** "Dependencia" en el backend; el portal guarda aquí la facultad. */
  department?: string
  semester?: string
  phone?: string
  is_active: boolean
  roles?: string[]
}

export function toUser(u: BackendUser, roles: string[] = u.roles ?? [], isSuperuser = false): User {
  const { role, areas } = fromBackendRoles(roles, isSuperuser)
  return {
    id: u.id,
    name: `${u.first_name} ${u.last_name}`.trim() || u.email,
    email: u.email,
    role,
    areas,
    program: u.program ?? '',
    faculty: u.department || facultyOf(u.program ?? '') || undefined,
    semester: u.semester || undefined,
    active: u.is_active,
    phone: u.phone || undefined,
    userType: u.user_type_display,
    // Los usuarios con rol de gestión no pasan por "Completa tu perfil"; un administrativo solo necesita su teléfono.
    profileComplete: role !== 'estudiante' || (u.user_type === 'ADMINISTRATIVE' ? !!u.phone : !!(u.phone && u.program)),
  }
}
