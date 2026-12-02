import type { Area, Role, User } from '@/types'
import { adminRoles, canManageHomePhotos, canManageParameters, canManagePortalContent, canManageSpaceCatalog, hasArea, institutionalRoles, staffRoles } from './roles'

export interface NavItem {
  label: string
  to: string
  icon: string
  roles?: Role[] // si se omite, es visible para todos
  area?: Area // visible solo para el administrador y el personal con esa área
  /** Regla propia (p. ej. un permiso del backend); tiene prioridad sobre `roles` y `area`. */
  can?: (user: Pick<User, 'role' | 'areas' | 'permissions'> | null) => boolean
  /** Submenú desplegable (sidebar de gestión). */
  children?: NavItem[]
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
]

/** Accesos por servicio (cinta de píldoras bajo la barra superior). */
export const servicePills: (NavItem & { tone: 'capacitaciones' | 'asesorias' | 'espacios' | 'tablets' | 'brand' })[] = [
  { label: 'Capacitaciones', to: '/capacitaciones', icon: 'graduation-cap', tone: 'capacitaciones' },
  { label: 'Asesorías', to: '/asesorias', icon: 'headset', tone: 'asesorias' },
  { label: 'Reserva de espacios', to: '/espacios', icon: 'door-open', tone: 'espacios' },
  { label: 'Préstamo de tablets', to: '/tablets', icon: 'tablet', tone: 'tablets' },
]

/** Sidebar del área de gestión. Cada ítem se muestra según el rol y las áreas asignadas. */
export const managementNav: NavGroup[] = [
  {
    title: 'Gestión central',
    items: [{ label: 'Panel principal', to: '/biblioteca', icon: 'layout-dashboard', roles: staffRoles }],
  },
  {
    title: 'Operación',
    items: [
      { label: 'Agenda de asesorías', to: '/facilitador/agenda', icon: 'calendar-days', area: 'asesorias' },
      { label: 'Capacitaciones', to: '/biblioteca/capacitaciones', icon: 'graduation-cap', area: 'capacitaciones' },
      {
        label: 'Espacios',
        to: '/biblioteca/reservas',
        icon: 'door-open',
        area: 'espacios',
        children: [
          { label: 'Reservas', to: '/biblioteca/reservas', icon: 'clipboard-list', area: 'espacios' },
          { label: 'Bloqueos', to: '/biblioteca/bloqueos', icon: 'ban', area: 'espacios' },
          // El catálogo lo editan el administrador y el gestor de espacios (permiso `spaces.manage_spaces`).
          { label: 'Catálogo', to: '/admin/espacios', icon: 'building', can: canManageSpaceCatalog },
        ],
      },
      // Las tablets solo las gestiona el administrador.
      {
        label: 'Tablets',
        to: '/biblioteca/tablets',
        icon: 'tablet',
        roles: adminRoles,
        children: [
          { label: 'Inventario', to: '/biblioteca/tablets', icon: 'tablet', roles: adminRoles },
          { label: 'Préstamo', to: '/biblioteca/prestamos', icon: 'clipboard-list', roles: adminRoles },
          { label: 'Novedades', to: '/biblioteca/novedades', icon: 'alert-triangle', roles: adminRoles },
        ],
      },
    ],
  },
  {
    title: 'Administración',
    items: [
      {
        label: 'Usuarios', to: '/admin/usuarios', icon: 'users', roles: adminRoles,
        children: [
          { label: 'Roles y permisos', to: '/admin/usuarios/roles', icon: 'key', roles: adminRoles },
          { label: 'Validar cuentas', to: '/admin/usuarios/validar', icon: 'shield-check', roles: adminRoles },
        ],
      },
      { label: 'Líneas de formación', to: '/admin/lineas-formacion', icon: 'book-open', roles: adminRoles },
      // Bandeja de solicitudes de asesoría y temas (permiso `advisories.manage_advisories`).
      { label: 'Solicitudes de asesoría', to: '/admin/asesorias', icon: 'headset', roles: adminRoles },
      {
        label: 'Portal',
        to: '/admin/guias',
        icon: 'globe',
        can: (u) => canManagePortalContent(u) || canManageHomePhotos(u),
        children: [
          { label: 'Guías', to: '/admin/guias', icon: 'book-open', can: canManagePortalContent },
          { label: 'Fotos de Inicio', to: '/admin/fotos-inicio', icon: 'image', can: canManageHomePhotos },
        ],
      },
      // También quien tiene el permiso adicional de parámetros.
      { label: 'Parámetros generales', to: '/admin/parametros', icon: 'settings', can: canManageParameters },
      { label: 'Estadísticas', to: '/admin/estadisticas', icon: 'bar-chart', roles: adminRoles },
    ],
  },
]

/** Pestañas del espacio personal del usuario. */
export const accountNav: NavItem[] = [
  { label: 'Mi información', to: '/mi-espacio', icon: 'user', roles: institutionalRoles },
  { label: 'Mis solicitudes', to: '/mi-espacio/solicitudes', icon: 'clipboard-list', roles: institutionalRoles },
  { label: 'Mis reservas', to: '/mi-espacio/reservas', icon: 'door-open', roles: institutionalRoles },
  { label: 'Notificaciones', to: '/mi-espacio/notificaciones', icon: 'bell', roles: institutionalRoles },
  { label: 'Gestión', to: '/biblioteca', icon: 'layout-dashboard', roles: staffRoles },
]

export const canSee = (item: Pick<NavItem, 'roles' | 'area' | 'can'>, user: Pick<User, 'role' | 'areas' | 'permissions'> | null) => {
  const role: Role = user?.role ?? 'visitante'
  if (item.can) return item.can(user)
  if (item.area) return hasArea(user, item.area)
  return !item.roles || item.roles.includes(role)
}
