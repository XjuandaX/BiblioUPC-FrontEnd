import type { IAuthService } from '../contracts'
import type { User } from '@/types'
import { ApiError, http, tokenStore } from './http'
import { db } from '../mock/db'
import { toUser, type BackendUser } from './roleMapping'
import { sessionAccess, type Access } from './session'
import { normalizePhone } from '@/utils/validation'

/** Las fotos que antes se guardaban en este navegador ya no se usan: el backend guarda la foto (2.1.0). */
const forgetLocalPhotos = () => {
  try {
    Object.keys(localStorage).filter((k) => k.startsWith('biblioteca.photo.')).forEach((k) => localStorage.removeItem(k))
  } catch {
    /* sin almacenamiento: nada que limpiar */
  }
}
forgetLocalPhotos()

/** Perfil + roles del usuario autenticado. `profile` evita volver a pedir `/me/` cuando ya se tiene. */
async function fetchUser(profile?: BackendUser): Promise<User> {
  const accessRequest = http.get<Access>('/me/access/')
  sessionAccess.track(accessRequest)
  const [me, access] = await Promise.all([profile ?? http.get<BackendUser>('/me/'), accessRequest])
  const full = toUser(me, access.roles, access.is_superuser, access.permissions)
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

  async updateProfile(_userId, patch) {
    // Solo los campos complementarios: nombre, correo y tipo de usuario son institucionales.
    const body: Record<string, string> = {}
    // Solo los 10 dígitos: el backend rechaza los paréntesis que el formulario sí admite.
    if (patch.phone !== undefined) body.phone = normalizePhone(patch.phone)
    if (patch.program !== undefined) body.program = patch.program
    // La facultad va en `faculty` (2.1.0) y en `department`, que es la que usan las estadísticas.
    if (patch.faculty !== undefined) body.department = body.faculty = patch.faculty
    if (patch.semester !== undefined) body.semester = patch.semester
    if (patch.campus !== undefined) body.campus = patch.campus
    if (patch.position !== undefined) body.position = patch.position
    let profile: BackendUser | undefined
    if (patch.photo !== undefined) {
      // La foto va en multipart; `photo` vacío la quita.
      const form = new FormData()
      Object.entries(body).forEach(([k, v]) => form.append(k, v))
      form.append('photo', patch.photo ?? '')
      profile = await http.patch<BackendUser>('/me/', form)
    }
    if (patch.signature !== undefined || (patch.photo === undefined && Object.keys(body).length)) {
      profile = await http.patch<BackendUser>('/me/', { ...(patch.photo === undefined ? body : {}), signature: patch.signature })
    }
    return fetchUser(profile)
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
        faculty: p.faculty ?? '',
        ...(p.campus ? { campus: p.campus } : {}),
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
