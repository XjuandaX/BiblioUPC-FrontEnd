import type { IAuthService } from '../contracts'
import type { User } from '@/types'
import { ApiError, http, tokenStore } from './http'
import { db } from '../mock/db'
import { toUser, type BackendUser } from './roleMapping'
import { sessionAccess, type Access } from './session'
import { normalizePhone } from '@/utils/validation'


const photoKey = (id: string) => `biblioteca.photo.${id}`
const readPhoto = (id: string) => {
  try {
    return localStorage.getItem(photoKey(id)) ?? undefined
  } catch {
    return undefined
  }
}

/** Perfil + roles del usuario autenticado. `profile` evita volver a pedir `/me/` cuando ya se tiene. */
async function fetchUser(profile?: BackendUser): Promise<User> {
  const accessRequest = http.get<Access>('/me/access/')
  sessionAccess.track(accessRequest)
  const [me, access] = await Promise.all([profile ?? http.get<BackendUser>('/me/'), accessRequest])
  const user = toUser(me, access.roles, access.is_superuser, access.permissions)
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
      sessionAccess.clear()
      return null
    }
  },

  /** No aplica con el backend real: el rol lo define el backend. */
  async signInDemo() {
    return null
  },

  async signOut() {
    tokenStore.clear()
    sessionAccess.clear()
  },

  async updateProfile(userId, patch) {
    // El backend solo permite editar teléfono, programa, dependencia (aquí, la facultad) y semestre;
    // nombre, correo y tipo de usuario son institucionales.
    const body: Record<string, string> = {}
    // Solo los 10 dígitos: el backend rechaza los paréntesis que el formulario sí admite.
    if (patch.phone !== undefined) body.phone = normalizePhone(patch.phone)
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

  /**
   * Registro de la comunidad (`POST /register/`, sin sesión). Solo se acepta el dominio @unicesar.edu.co; la cuenta
   * queda activa y sin rol, y se registra la aceptación de la política de datos. Después se inicia sesión.
   */
  async register(p) {
    const student = p.userType === 'Estudiante'
    await http.post(
      '/register/',
      {
        email: p.email.trim().toLowerCase(),
        password: p.password,
        institutional_id: p.institutionalId.trim(),
        first_name: p.firstName.trim(),
        last_name: p.lastName.trim(),
        user_type: USER_TYPE_TO_BACKEND[p.userType],
        phone: normalizePhone(p.phone),
        department: p.faculty ?? '',
        ...(student ? { program: p.program ?? '', semester: p.semester ?? '' } : {}),
        accept_privacy: p.privacyAccepted,
      },
      { auth: false },
    )
  },

  /** Cuentas anteriores al registro o cambio de versión de la política (`privacy_acceptance_required`). */
  async acceptPrivacy() {
    return fetchUser(await http.post<BackendUser>('/me/privacy-acceptance/'))
  },
}

const USER_TYPE_TO_BACKEND = { Estudiante: 'STUDENT', Docente: 'TEACHER', Administrativo: 'ADMINISTRATIVE' } as const

/** El endpoint todavía no existe en el backend (responde 404). */
export const notAvailable = (what: string) =>
  new ApiError(`${what} aún no está disponible en el servidor. El equipo de backend debe habilitarlo.`, 501)
