import { http, tokenStore } from './http'

export interface Access {
  roles: string[]
  permissions: string[]
  is_superuser: boolean
}

let current: Promise<Access | null> | null = null

/**
 * Permisos de la sesión (`/me/access/`) para que los servicios elijan entre el endpoint del personal y el público
 * sin provocar un 403. Lo llena el inicio de sesión; si un servicio pregunta antes, se consulta una sola vez.
 */
export const sessionAccess = {
  track(access: Promise<Access>) {
    current = access.catch(() => null)
  },
  clear() {
    current = null
  },
  async can(code: string): Promise<boolean> {
    if (!tokenStore.get()) return false
    current ??= http.get<Access>('/me/access/').catch(() => null)
    const access = await current
    return !!access && (access.is_superuser || access.permissions.includes(code))
  },
}
