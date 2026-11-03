import type { IAuthService } from '../contracts'
import type { User } from '@/types'
import { ApiError, http, tokenStore } from './http'
import { db } from '../mock/db'
import { toUser, type BackendUser } from './roleMapping'

interface Access {
  roles: string[]
  permissions: string[]
  is_superuser: boolean
}

const photoKey = (id: string) => `biblioteca.photo.${id}`
const readPhoto = (id: string) => {
  try {
    return localStorage.getItem(photoKey(id)) ?? undefined
  } catch {
    return undefined
  }
}

/** Perfil + roles del usuario autenticado. */
async function fetchUser(): Promise<User> {
  const [profile, access] = await Promise.all([http.get<BackendUser>('/me/'), http.get<Access>('/me/access/')])
  const user = toUser(profile, access.roles, access.is_superuser)
  // La API aún no guarda foto de perfil: se conserva en este navegador.
  const full = { ...user, photo: readPhoto(user.id) }
  // Los módulos que aún usan datos de ejemplo (espacios, asesorías…) necesitan conocer al usuario de la sesión.
  const i = db.users.findIndex((u) => u.id === full.id)
  if (i >= 0) db.users[i] = full
  else db.users.push(full)
  return full
}

export const authService: IAuthService = {
  async signIn(email, password) {
    try {
      const tokens = await http.post<{ access: string; refresh: string }>('/token/', { email: email.trim().toLowerCase(), password }, { auth: false })
      tokenStore.set(tokens)
    } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.status === 400)) throw new ApiError('Correo o contraseña incorrectos.', e.status)
      throw e
    }
    return fetchUser()
  },

  async restoreSession() {
    if (!tokenStore.get()) return null
    try {
      return await fetchUser()
    } catch {
      tokenStore.clear()
      return null
    }
  },

  /** No aplica con el backend real: el rol lo define el backend. */
  async signInDemo() {
    return null
  },

  async signOut() {
    tokenStore.clear()
  },

  async updateProfile(userId, patch) {
    // El backend solo permite editar teléfono, programa, dependencia (aquí, la facultad) y semestre;
    // nombre, correo y tipo de usuario son institucionales.
    const body: Record<string, string> = {}
    if (patch.phone !== undefined) body.phone = patch.phone
    if (patch.program !== undefined) body.program = patch.program
    if (patch.faculty !== undefined) body.department = patch.faculty
    if (patch.semester !== undefined) body.semester = patch.semester
    if (Object.keys(body).length) await http.patch('/me/', body)
    if ('photo' in patch) {
      try {
        patch.photo ? localStorage.setItem(photoKey(userId), patch.photo) : localStorage.removeItem(photoKey(userId))
      } catch {
        /* sin almacenamiento: la foto no se conserva */
      }
    }
    return fetchUser()
  },
}
