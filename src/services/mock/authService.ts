import type { IAuthService } from '../contracts'
import { demoUserByRole } from '@/mocks/users'
import { clone, delay } from '@/utils/misc'
import { db } from './db'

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
    Object.assign(user, patch)
    return clone(user)
  },
}
