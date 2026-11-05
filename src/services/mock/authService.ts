import type { IAuthService } from '../contracts'
import { demoUserByRole } from '@/mocks/users'
import type { RegistrationPayload, User } from '@/types'
import { clone, delay, nextId } from '@/utils/misc'
import { db } from './db'

export const authService: IAuthService = {
  async signIn(email, password) {
    await delay(600)
    const mail = email.trim().toLowerCase()
    if (!mail.endsWith('@unicesar.edu.co')) throw new Error('Usa tu correo institucional (@unicesar.edu.co).')
    // Maqueta: cualquier contraseña no vacía es válida para un usuario existente.
    const user = db.users.find((u) => u.email === mail)
    const request = db.registrationRequests.find((r) => r.email === mail && r.status !== 'Aprobada')
    if (!user && request?.status === 'Pendiente') throw new Error('Tu solicitud de cuenta está pendiente: espera a que el administrador la acepte.')
    if (!user && request?.status === 'Rechazada') throw new Error(`Tu solicitud de cuenta fue rechazada${request.reason ? `: ${request.reason}` : '.'}`)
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
    Object.assign(user, patch)
    return clone(user)
  },
  async register(payload) {
    await delay(700)
    const email = payload.email.trim().toLowerCase()
    if (db.users.some((u) => u.email === email) || db.registrationRequests.some((r) => r.email === email && r.status === 'Pendiente')) {
      throw new Error('Ya existe una cuenta o una solicitud con este correo institucional.')
    }
    if (!payload.termsAccepted) throw new Error('Debes aceptar el reglamento para registrarte.')
    if (payload.userType === 'Estudiante' && !payload.studentCard) throw new Error('Adjunta la imagen de tu carné estudiantil.')
    const name = `${payload.firstName.trim()} ${payload.lastName.trim()}`
    // Toda cuenta nueva queda pendiente: el administrador revisa los datos (y el carné de los estudiantes) y la acepta.
    db.registrationRequests.unshift({
      id: nextId('rr'), name, email, userType: payload.userType, phone: payload.phone, createdAt: new Date().toISOString(), status: 'Pendiente',
      faculty: payload.faculty, program: payload.program, semester: payload.semester, studentCard: payload.studentCard, payload,
    })
    return { pending: true }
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
  active: true,
  areas: [],
})
