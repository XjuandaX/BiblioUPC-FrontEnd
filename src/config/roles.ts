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

/** El administrador accede a todas las áreas; el facilitador solo a las que se le asignaron. */
export const hasArea = (user: Pick<User, 'role' | 'areas'> | null | undefined, area: Area) =>
  !!user && (user.role === 'administrador' || (user.role === 'facilitador' && user.areas.includes(area)))

/** Pantalla inicial de cada rol tras iniciar sesión. */
export const homeByRole: Record<Role, string> = {
  visitante: '/',
  estudiante: '/mi-espacio',
  facilitador: '/biblioteca',
  administrador: '/biblioteca',
}
