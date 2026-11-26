import type { Area, ExtraPermission, Role, User } from '@/types'

export const roleLabels: Record<Role, string> = {
  visitante: 'Visitante',
  estudiante: 'Comunidad universitaria',
  facilitador: 'Facilitador',
  gestor_espacios: 'Gestor de espacios',
  administrador: 'Administración de la biblioteca',
}

export const allRoles = Object.keys(roleLabels) as Role[]

/** Roles con sesión iniciada (acceso a Mi cuenta). */
export const institutionalRoles: Role[] = ['estudiante', 'facilitador', 'gestor_espacios', 'administrador']
export const adminRoles: Role[] = ['administrador']
/** Roles del personal, con acceso al área de gestión; qué ve cada uno depende de sus áreas. */
export const staffRoles: Role[] = ['facilitador', 'gestor_espacios', 'administrador']

export const areaLabels: Record<Area, string> = {
  asesorias: 'Asesorías',
  capacitaciones: 'Capacitaciones',
  espacios: 'Espacios y reservas',
  tablets: 'Préstamo de tablets',
}

/** Áreas que da cada rol del personal (el administrador accede a todas). */
export const areasByRole: Partial<Record<Role, Area[]>> = {
  facilitador: ['asesorias', 'capacitaciones'],
  gestor_espacios: ['espacios'],
}

/**
 * El administrador accede a todas las áreas; el facilitador y el gestor de espacios, a las de su rol.
 * El préstamo de tablets lo gestiona únicamente el administrador.
 */
export const hasArea = (user: Pick<User, 'role' | 'areas'> | null | undefined, area: Area) =>
  !!user && (user.role === 'administrador' || (area !== 'tablets' && staffRoles.includes(user.role) && user.areas.includes(area)))

/**
 * Catálogo de espacios (permiso `spaces.manage_spaces`): el administrador y el gestor de espacios. Si el backend
 * todavía no le da ese permiso al gestor (esquema anterior), el menú no se muestra.
 */
export const canManageSpaceCatalog = (user: Pick<User, 'role' | 'permissions'> | null | undefined) =>
  !!user && (user.role === 'administrador' || (user.role === 'gestor_espacios' && (!user.permissions || user.permissions.includes('spaces.manage_spaces'))))

/** Parámetros generales, festivos incluidos (permiso `system_config.manage_parameters`). Sin lista de permisos (demo), el administrador. */
export const canManageParameters = (user: Pick<User, 'role' | 'permissions'> | null | undefined) =>
  !!user && (user.permissions ? user.permissions.includes('system_config.manage_parameters') : user.role === 'administrador')

/** Un permiso del backend; sin lista de permisos (demostración), solo el administrador. */
const hasPermission = (user: Pick<User, 'role' | 'permissions'> | null | undefined, code: string) =>
  !!user && (user.permissions ? user.permissions.includes(code) : user.role === 'administrador')

/** Servicios del portal y guías (permiso `portal.manage_content`, «novedades»). */
export const canManagePortalContent = (user: Pick<User, 'role' | 'permissions'> | null | undefined) => hasPermission(user, 'portal.manage_content')
/** Fotos del carrusel de Inicio (permiso `portal.manage_home_photos`). */
export const canManageHomePhotos = (user: Pick<User, 'role' | 'permissions'> | null | undefined) => hasPermission(user, 'portal.manage_home_photos')
/** Personal con algún permiso de administración del portal (para mostrar el área de gestión). */
export const canManagePortal = (user: Pick<User, 'role' | 'permissions'> | null | undefined) =>
  canManagePortalContent(user) || canManageHomePhotos(user) || canManageParameters(user)

/** Permisos que se pueden dar por persona, además de los de su rol (`/users/{id}/permissions/`). */
export const extraPermissionOptions: { code: ExtraPermission; label: string; help: string }[] = [
  { code: 'portal.manage_content', label: 'Novedades y contenidos del portal', help: 'Servicios del portal y guías de la biblioteca.' },
  { code: 'portal.manage_home_photos', label: 'Fotos de Inicio', help: 'Las imágenes del carrusel de la portada.' },
  { code: 'system_config.manage_parameters', label: 'Parámetros generales', help: 'Plazos, horarios, festivos, límites y correo institucional.' },
]

/** Rol de gestión de un usuario, tal como se muestra y se asigna en "Usuarios y permisos" (HU-07). */
export type StaffPosition = 'ninguno' | 'facilitador' | 'gestor_espacios' | 'administrador'
export const staffPositions: { id: StaffPosition; label: string; help: string; role: Role; areas: Area[] }[] = [
  { id: 'ninguno', label: 'Sin rol (comunidad)', help: 'Estudiante, docente o administrativo: pide servicios y consulta sus solicitudes, reservas y notificaciones.', role: 'estudiante', areas: [] },
  { id: 'facilitador', label: 'Facilitador', help: 'Atiende su agenda de asesorías y la bandeja de solicitudes de capacitación.', role: 'facilitador', areas: areasByRole.facilitador! },
  { id: 'gestor_espacios', label: 'Gestor de espacios', help: 'Administra el catálogo de espacios, las reservas y los bloqueos.', role: 'gestor_espacios', areas: areasByRole.gestor_espacios! },
  { id: 'administrador', label: 'Administración de la biblioteca', help: 'Acceso total, incluido el préstamo de tablets. Es una sola persona y no se asigna desde la app.', role: 'administrador', areas: [] },
]
/** Roles que se pueden asignar desde la app: el administrador se nombra con el comando `set_library_admin` del backend. */
export const assignablePositions = staffPositions.filter((p) => p.id !== 'administrador')

/** Rol de gestión de un usuario según su rol. */
export const positionOf = (u: Pick<User, 'role'>): StaffPosition =>
  u.role === 'administrador' ? 'administrador' : u.role === 'facilitador' ? 'facilitador' : u.role === 'gestor_espacios' ? 'gestor_espacios' : 'ninguno'

/** Roles anteriores del backend que ya no se asignan; se muestran para que el administrador los reemplace. */
const LEGACY_ROLES: Record<string, string> = {
  'Personal autorizado': 'Personal autorizado (anterior)',
  'Personal de espacios': 'Personal de espacios (anterior)',
  'Responsable de préstamos': 'Responsable de préstamos (anterior)',
}
export const legacyRolesOf = (u: Pick<User, 'backendRoles'>) => {
  const roles = u.backendRoles ?? []
  // Con el esquema anterior del backend, al facilitador se le suma «Personal autorizado» para la bandeja de capacitaciones.
  const isFacilitator = roles.includes('Facilitador') || roles.includes('facilitador')
  return roles.filter((r) => r in LEGACY_ROLES && !(isFacilitator && r === 'Personal autorizado')).map((r) => LEGACY_ROLES[r])
}

/** Etiquetas para listados: el rol actual y, si los tiene, los roles anteriores. */
export const positionLabels = (u: Pick<User, 'role' | 'areas' | 'backendRoles'>): string[] => {
  const main = staffPositions.find((p) => p.id === positionOf(u))!.label
  const extra = u.role === 'facilitador' && u.areas.includes('espacios') ? ['Gestor de espacios'] : []
  return [main, ...extra, ...legacyRolesOf(u)]
}

/** Pantalla inicial de cada rol tras iniciar sesión. */
export const homeByRole: Record<Role, string> = {
  visitante: '/',
  estudiante: '/mi-espacio',
  facilitador: '/biblioteca',
  gestor_espacios: '/biblioteca',
  administrador: '/biblioteca',
}
