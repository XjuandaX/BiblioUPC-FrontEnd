import type { Role } from '@/types'
import { adminRoles, institutionalRoles, libraryRoles, staffRoles } from './roles'

export interface NavItem {
  label: string
  to: string
  icon: string
  roles?: Role[] // si se omite, es visible para todos
}

export interface NavGroup {
  title: string
  items: NavItem[]
}

/** Navegación pública (barra superior). */
export const publicNav: NavItem[] = [
  { label: 'Inicio', to: '/', icon: 'home' },
  { label: 'Servicios', to: '/servicios', icon: 'layout-grid' },
  { label: 'Recursos', to: '/recursos', icon: 'library' },
  { label: 'Actividades', to: '/capacitaciones', icon: 'calendar' },
]

/** Accesos por servicio (cinta de píldoras bajo la barra superior). */
export const servicePills: (NavItem & { tone: 'violet' | 'cyan' | 'lime' | 'orange' | 'brand' })[] = [
  { label: 'Capacitaciones', to: '/capacitaciones', icon: 'graduation-cap', tone: 'violet' },
  { label: 'Asesorías', to: '/asesorias', icon: 'headset', tone: 'cyan' },
  { label: 'Reserva de espacios', to: '/espacios', icon: 'door-open', tone: 'lime' },
  { label: 'Préstamo de tablets', to: '/tablets', icon: 'tablet', tone: 'orange' },
  { label: 'Recursos & catálogo', to: '/recursos', icon: 'library', tone: 'brand' },
]

/** Sidebar del área de gestión (biblioteca, administrador, facilitador). */
export const managementNav: NavGroup[] = [
  {
    title: 'Gestión central',
    items: [
      { label: 'Panel principal', to: '/biblioteca', icon: 'layout-dashboard', roles: libraryRoles },
      { label: 'Mi agenda', to: '/facilitador', icon: 'calendar-days', roles: ['facilitador'] },
    ],
  },
  {
    title: 'Operación',
    items: [
      { label: 'Capacitaciones', to: '/biblioteca/capacitaciones', icon: 'graduation-cap', roles: libraryRoles },
      { label: 'Reservas', to: '/biblioteca/reservas', icon: 'door-open', roles: libraryRoles },
      { label: 'Bloqueos', to: '/biblioteca/bloqueos', icon: 'ban', roles: libraryRoles },
      { label: 'Tablets', to: '/biblioteca/tablets', icon: 'tablet', roles: libraryRoles },
      { label: 'Agenda de asesorías', to: '/facilitador/agenda', icon: 'calendar-days', roles: staffRoles },
    ],
  },
  {
    title: 'Administración',
    items: [
      { label: 'Contenidos', to: '/admin/contenidos', icon: 'file-text', roles: adminRoles },
      { label: 'Usuarios y roles', to: '/admin/usuarios', icon: 'users', roles: adminRoles },
      { label: 'Líneas de formación', to: '/admin/lineas-formacion', icon: 'book-open', roles: adminRoles },
      { label: 'Asesorías y jornadas', to: '/admin/asesorias', icon: 'headset', roles: adminRoles },
      { label: 'Catálogo de espacios', to: '/admin/espacios', icon: 'building', roles: adminRoles },
      { label: 'Parámetros generales', to: '/admin/parametros', icon: 'settings', roles: adminRoles },
      { label: 'Estadísticas', to: '/admin/estadisticas', icon: 'bar-chart', roles: adminRoles },
    ],
  },
]

/** Pestañas del espacio personal del usuario. */
export const accountNav: NavItem[] = [
  { label: 'Mi información', to: '/mi-espacio', icon: 'user', roles: institutionalRoles },
  { label: 'Mis solicitudes', to: '/mi-espacio/solicitudes', icon: 'clipboard-list', roles: institutionalRoles },
  { label: 'Mis reservas', to: '/mi-espacio/reservas', icon: 'door-open', roles: institutionalRoles },
]

export const canSee = (item: { roles?: Role[] }, role: Role) => !item.roles || item.roles.includes(role)
