import type { Area, Role, User } from '@/types'

export const roleLabels: Record<Role, string> = {
  visitante: 'Visitante',
  estudiante: 'Estudiante',
  facilitador: 'Facilitador',
  administrador: 'Administrador',
}

export const allRoles = Object.keys(roleLabels) as Role[]

/** Roles con sesión iniciada (acceso a Mi cuenta). */
export const institutionalRoles: Role[] = ['estudiante', 'facilitador', 'administrador']
export const adminRoles: Role[] = ['administrador']
/** Roles con acceso al área de gestión; qué ve cada uno depende de sus áreas. */
export const staffRoles: Role[] = ['facilitador', 'administrador']

export const areaLabels: Record<Area, string> = {
  asesorias: 'Asesorías',
  capacitaciones: 'Capacitaciones',
  actividades: 'Actividades',
  espacios: 'Espacios y reservas',
  tablets: 'Préstamo de tablets',
}
export const allAreas = Object.keys(areaLabels) as Area[]
/** Áreas que se pueden asignar desde "Usuarios y permisos": "Actividades" no existe como rol en el backend. */
export const assignableAreas: Area[] = allAreas.filter((a) => a !== 'actividades')

/**
 * El administrador accede a todas las áreas; el resto del personal solo a las que se le asignaron.
 * El préstamo de tablets lo gestiona únicamente el administrador.
 */
export const hasArea = (user: Pick<User, 'role' | 'areas'> | null | undefined, area: Area) =>
  !!user && (user.role === 'administrador' || (area !== 'tablets' && user.role === 'facilitador' && user.areas.includes(area)))

/** Roles que el administrador asigna a sus trabajadores en "Usuarios y permisos" (HU-07). */
export type StaffPosition = 'ninguno' | 'facilitador' | 'espacios' | 'administrador'
export const staffPositions: { id: StaffPosition; label: string; help: string; role: Role; areas: Area[] }[] = [
  { id: 'ninguno', label: 'Sin rol de gestión', help: 'Usuario de los servicios: solicita, reserva y consulta sus solicitudes.', role: 'estudiante', areas: [] },
  { id: 'facilitador', label: 'Facilitador', help: 'Se encarga de las asesorías: agenda, resultado de las citas, cambios de fecha y rechazos.', role: 'facilitador', areas: ['asesorias'] },
  { id: 'espacios', label: 'Personal de espacios', help: 'Gestiona las reservas y los bloqueos de los espacios. El catálogo lo edita el administrador.', role: 'facilitador', areas: ['espacios'] },
  { id: 'administrador', label: 'Administrador', help: 'Acceso total: configuración, usuarios, estadísticas, catálogo de espacios y préstamo de tablets.', role: 'administrador', areas: [] },
]
/** Rol de gestión de un usuario según su rol y sus áreas. */
export const positionOf = (u: Pick<User, 'role' | 'areas'>): StaffPosition =>
  u.role === 'administrador' ? 'administrador' : u.role !== 'facilitador' ? 'ninguno' : u.areas.includes('asesorias') ? 'facilitador' : u.areas.includes('espacios') ? 'espacios' : 'ninguno'
/** Etiqueta para listados; muestra también roles anteriores que ya no se asignan (capacitaciones, tablets). */
export const positionLabels = (u: Pick<User, 'role' | 'areas'>): string[] => {
  if (u.role === 'administrador') return ['Administrador']
  if (u.role !== 'facilitador') return ['Sin rol de gestión']
  const names: Partial<Record<Area, string>> = { asesorias: 'Facilitador', espacios: 'Personal de espacios', capacitaciones: 'Personal autorizado (capacitaciones)', tablets: 'Responsable de préstamos (anterior)' }
  const out = u.areas.map((a) => names[a]).filter((x): x is string => !!x)
  return out.length ? out : ['Sin rol de gestión']
}

/** Pantalla inicial de cada rol tras iniciar sesión. */
export const homeByRole: Record<Role, string> = {
  visitante: '/',
  estudiante: '/mi-espacio',
  facilitador: '/biblioteca',
  administrador: '/biblioteca',
}
