import type { IAuthService } from '../contracts'
import { demoUserByRole } from '@/mocks/users'
import type { RegistrationPayload, User } from '@/types'
import { clone, delay, nextId } from '@/utils/misc'
import { db, sessionUserId } from './db'

export const authService: IAuthService = {
  async signIn(email, password) {
    await delay(600)
    const mail = email.trim().toLowerCase()
    if (!mail.endsWith('@unicesar.edu.co')) throw new Error('Usa tu correo institucional (@unicesar.edu.co).')
    // Maqueta: cualquier contraseña no vacía es válida para un usuario existente.
    const user = db.users.find((u) => u.email === mail)
    if (!user || !password) throw new Error('Correo o contraseña incorrectos.')
    if (!user.active) throw new Error('Tu cuenta está inactiva. Comunícate con la Biblioteca.')
    return clone(user)
  },
  /** Modo ejemplo: el rol elegido se recuerda en el navegador. */
  async restoreSession() {
    let stored: string | null = null
    try {
      stored = localStorage.getItem('crai.demoRole')
    } catch {
      /* sin almacenamiento */
    }
    const id = stored ? demoUserByRole[stored] : undefined
    const user = db.users.find((u) => u.id === id)
    return user ? clone(user) : null
  },
  async signInDemo(role) {
    await delay(200)
    const id = demoUserByRole[role]
    const user = db.users.find((u) => u.id === id)
    return user ? clone(user) : null
  },
  async signOut() {
    await delay(100)
  },
  async updateProfile(userId, patch) {
    await delay()
    const user = db.users.find((u) => u.id === userId)
    if (!user) throw new Error('Usuario no encontrado')
    const { photo, campus, ...rest } = patch
    Object.assign(user, rest)
    if (campus !== undefined) user.campus = campus || undefined
    // La demostración no tiene servidor de archivos: la foto se guarda como data URL en memoria.
    if (photo !== undefined) user.photo = photo ? await new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(photo) }) : undefined
    return clone(user)
  },
  async register(payload) {
    await delay(700)
    const email = payload.email.trim().toLowerCase()
    if (!email.endsWith('@unicesar.edu.co')) throw new Error('Correo: usa tu correo institucional (@unicesar.edu.co).')
    if (db.users.some((u) => u.email === email)) throw new Error('Correo: ya existe una cuenta con ese correo.')
    if (db.users.some((u) => u.institutionalId && u.institutionalId === payload.institutionalId.trim())) throw new Error('Identificación: ya existe una cuenta con esa identificación.')
    if (!payload.privacyAccepted) throw new Error('Debes aceptar la política de tratamiento de datos personales.')
    // La cuenta queda activa de inmediato y sin rol.
    db.users.push({ ...newUser(email, `${payload.firstName.trim()} ${payload.lastName.trim()}`, payload), id: nextId('u') })
  },
  async acceptPrivacy() {
    await delay(300)
    const user = db.users.find((u) => u.id === sessionUserId())
    if (!user) throw new Error('Inicia sesión de nuevo.')
    user.privacyRequired = false
    user.privacyAcceptedAt = new Date().toISOString()
    return clone(user)
  },
}

/** Usuario creado desde el registro: entra con rol base y el perfil ya completo. */
export const newUser = (email: string, name: string, p: RegistrationPayload): Omit<User, 'id'> => ({
  name,
  email,
  role: 'estudiante',
  userType: p.userType,
  program: p.program ?? '',
  faculty: p.faculty,
  semester: p.semester,
  phone: p.phone,
  institutionalId: p.institutionalId,
  active: true,
  areas: [],
})
