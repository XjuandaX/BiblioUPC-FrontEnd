import type { IUsersService } from '../contracts'
import { clone, delay, nextId } from '@/utils/misc'
import { db } from './db'
import { newUser } from './authService'
import { matches, paginate } from './paginate'

const find = (id: string) => {
  const u = db.users.find((x) => x.id === id)
  if (!u) throw new Error('Usuario no encontrado')
  return u
}

export const usersService: IUsersService = {
  async list(options) {
    await delay()
    return clone(db.users.filter((u) => !options?.role || u.role === options.role))
  },
  async listPage(query) {
    await delay(200)
    return clone(paginate(db.users.filter((u) => (!query.role || u.role === query.role) && matches(query.search, u.name, u.email)), query))
  },
  async setActive(userId, active) {
    await delay()
    const u = find(userId)
    u.active = active
    return clone(u)
  },
  async setRole(userId, role, areas = []) {
    await delay()
    const u = find(userId)
    u.role = role
    u.areas = role === 'facilitador' || role === 'gestor_espacios' ? areas : []
    return clone(u)
  },
  async listRegistrationRequests() {
    await delay()
    return clone(db.registrationRequests.map(({ payload: _payload, ...r }) => r))
  },
  async decideRegistration(id, approve, reason) {
    await delay()
    const r = db.registrationRequests.find((x) => x.id === id)
    if (!r) throw new Error('Solicitud no encontrada')
    if (r.status !== 'Pendiente') throw new Error('Esta solicitud ya fue atendida.')
    r.status = approve ? 'Aprobada' : 'Rechazada'
    r.reason = reason || undefined
    if (approve && !db.users.some((u) => u.email === r.email)) {
      const p = r.payload ?? { firstName: r.name, lastName: '', userType: r.userType, email: r.email, password: '', phone: r.phone, faculty: r.faculty, program: r.program, semester: r.semester, termsAccepted: true }
      db.users.push({ ...newUser(r.email, r.name, p), id: nextId('u') })
    }
  },
}
