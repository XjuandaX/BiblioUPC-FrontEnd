import { API_URL } from '@/config/env'
import { absoluteUrl } from './shared'
import type { Area, Role, User } from '@/types'
import { areasByRole } from '@/config/roles'
import { facultyOf } from '@/config/academics'

/**
 * Traducción entre los roles del backend (RBAC) y el modelo del frontend (rol + áreas).
 *
 * Esquema de roles (plan de reestructuración del backend): tres roles del personal, identificados por `code`.
 *
 *   Backend (code · nombre)                                   →  Frontend
 *   administrador · Administración de la biblioteca          →  administrador (todas las áreas, incluidas las tablets)
 *   facilitador · Facilitador                                 →  facilitador · asesorías + capacitaciones
 *   gestor_espacios · Gestor de espacios                      →  gestor_espacios · espacios (catálogo, reservas y bloqueos)
 *   (sin roles)                                               →  estudiante = comunidad universitaria
 *
 * Mientras el backend no publique la migración, los roles llegan por nombre con el esquema anterior. Por eso cada
 * nombre viejo se traduce a su rol nuevo: «Administrador» → administrador, «Personal autorizado» → facilitador,
 * «Personal de espacios» → gestor_espacios. «Responsable de préstamos» y «Usuario» desaparecen: no dan rol.
 */
export type BackendRoleCode = 'administrador' | 'facilitador' | 'gestor_espacios'

const CODE_BY_NAME: Record<string, BackendRoleCode> = {
  administrador: 'administrador',
  Administrador: 'administrador',
  'Administración de la biblioteca': 'administrador',
  facilitador: 'facilitador',
  Facilitador: 'facilitador',
  'Personal autorizado': 'facilitador',
  gestor_espacios: 'gestor_espacios',
  'Gestor de espacios': 'gestor_espacios',
  'Personal de espacios': 'gestor_espacios',
}

/** Código de un rol del backend, venga como `code` o como nombre (nuevo o anterior). */
export const roleCodeOf = (role: string | { code?: string | null; name: string }): BackendRoleCode | undefined =>
  typeof role === 'string' ? CODE_BY_NAME[role] : CODE_BY_NAME[role.code ?? ''] ?? CODE_BY_NAME[role.name]

/** Permiso del backend que habilita cada área de gestión (se usa cuando se conocen los permisos de la sesión). */
const PERMISSION_BY_AREA: Partial<Record<Area, string>> = {
  capacitaciones: 'trainings.manage_requests',
  espacios: 'spaces.manage_reservations',
}

/**
 * Rol y áreas del frontend a partir de los roles del backend. Con `permissions` (los de `/me/access/`), cada área
 * se confirma con su permiso: así un facilitador no ve la bandeja de capacitaciones si el backend aún no le da
 * `trainings.manage_requests`, y la ve quien tenga ese permiso por otro rol.
 */
export function fromBackendRoles(names: string[], isSuperuser = false, permissions?: string[]): { role: Role; areas: Area[] } {
  const codes = new Set(names.map((n) => roleCodeOf(n)).filter((c): c is BackendRoleCode => !!c))
  if (isSuperuser || codes.has('administrador')) return { role: 'administrador', areas: [] }
  let areas = [...new Set([...codes].flatMap((c) => areasByRole[c] ?? []))]
  if (permissions) {
    const granted = (Object.keys(PERMISSION_BY_AREA) as Area[]).filter((a) => permissions.includes(PERMISSION_BY_AREA[a]!))
    areas = [...new Set([...areas.filter((a) => !PERMISSION_BY_AREA[a] || granted.includes(a)), ...granted])]
  }
  const role: Role = codes.has('facilitador') ? 'facilitador' : codes.has('gestor_espacios') || areas.includes('espacios') ? 'gestor_espacios' : areas.length ? 'facilitador' : 'estudiante'
  return { role, areas }
}

/** Código del rol del backend que corresponde a un rol del frontend (el administrador no se asigna desde la app). */
export function toBackendRole(role: Role): BackendRoleCode | null {
  return role === 'facilitador' || role === 'gestor_espacios' ? role : null
}

/**
 * Roles que el frontend puede quitar al cambiar el rol de un trabajador: los dos asignables y los anteriores que
 * desaparecen. El administrador y el rol base «Usuario» nunca se tocan.
 */
export const REMOVABLE_BACKEND_ROLES = ['facilitador', 'gestor_espacios', 'Facilitador', 'Gestor de espacios', 'Personal autorizado', 'Personal de espacios', 'Responsable de préstamos']

/** `user_type` del backend → nombre que muestra el portal (el listado `/users/` no trae `user_type_display`). */
const USER_TYPE_LABEL: Record<string, string> = { STUDENT: 'Estudiante', TEACHER: 'Docente', ADMINISTRATIVE: 'Administrativo' }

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
  /** 2.1.0: sede, facultad, cargo y foto (URL o null). */
  campus?: string
  faculty?: string
  signature?: User['signature']
  position?: string
  photo?: string | null
  is_active: boolean
  roles?: string[]
  /** Solo en `/me/`: política de tratamiento de datos. */
  privacy_acceptance_required?: boolean
  privacy_accepted_at?: string | null
  privacy_version?: string | null
}

export function toUser(u: BackendUser, roles: string[] = u.roles ?? [], isSuperuser = false, permissions?: string[]): User {
  const { role, areas } = fromBackendRoles(roles, isSuperuser, permissions)
  return {
    id: u.id,
    name: `${u.first_name} ${u.last_name}`.trim() || u.email,
    email: u.email,
    role,
    areas,
    program: u.program ?? '',
    faculty: u.faculty || u.department || facultyOf(u.program ?? '') || undefined,
    semester: u.semester || undefined,
    active: u.is_active,
    phone: u.phone || undefined,
    campus: u.campus === 'VALLEDUPAR' || u.campus === 'AGUACHICA' ? u.campus : undefined,
    signature: u.signature,
    position: u.position || undefined,
    photo: absoluteUrl(u.photo, API_URL ?? '') || undefined,
    userType: (u.user_type && USER_TYPE_LABEL[u.user_type]) || u.user_type_display || undefined,
    backendRoles: roles,
    ...(permissions ? { permissions } : {}),
    institutionalId: u.institutional_id || undefined,
    privacyRequired: u.privacy_acceptance_required ?? false,
    privacyAcceptedAt: u.privacy_accepted_at ?? undefined,
  }
}
