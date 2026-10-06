import type { Role } from '@/types'

export const roleLabels: Record<Role, string> = {
  visitante: 'Visitante',
  estudiante: 'Estudiante',
  docente: 'Docente',
  administrativo: 'Administrativo',
  facilitador: 'Facilitador',
  biblioteca: 'Personal de Biblioteca',
  administrador: 'Administrador',
}

export const allRoles = Object.keys(roleLabels) as Role[]

/** Roles con sesión institucional iniciada (acceso a Mi espacio). */
export const institutionalRoles: Role[] = [
  'estudiante',
  'docente',
  'administrativo',
  'facilitador',
  'biblioteca',
  'administrador',
]

export const libraryRoles: Role[] = ['biblioteca', 'administrador']
export const adminRoles: Role[] = ['administrador']
export const facilitatorRoles: Role[] = ['facilitador', 'administrador']
export const staffRoles: Role[] = ['facilitador', 'biblioteca', 'administrador']

/** Pantalla inicial de cada rol tras iniciar sesión. */
export const homeByRole: Record<Role, string> = {
  visitante: '/',
  estudiante: '/mi-espacio',
  docente: '/mi-espacio',
  administrativo: '/mi-espacio',
  facilitador: '/facilitador',
  biblioteca: '/biblioteca',
  administrador: '/biblioteca',
}
