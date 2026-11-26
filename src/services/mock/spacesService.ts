import { eachDayOfInterval, endOfMonth, parseISO, startOfMonth } from 'date-fns'
import type { ISpacesService } from '../contracts'
import type { CellState, Reservation, SlotSuggestion, Space, SpaceBlock } from '@/types'
import { addDaysISO, fmt, fmtTime, overlaps, toISODate, today } from '@/utils/dates'
import { clone, delay, nextId } from '@/utils/misc'
import { SPACE_SLOTS, WEEK_DAYS, isOfficeSlot, slotKey } from '@/config/schedule'
import { db, pushRequest, syncRequest } from './db'
import { notify } from './notify'

const ACTIVE = ['Pendiente', 'En revisión', 'Aprobada']
const activeReservations = (spaceId: string, date: string, ignoreId?: string) =>
  db.reservations.filter((r) => r.spaceId === spaceId && r.date === date && ACTIVE.includes(r.status) && r.id !== ignoreId)
/** ¿El bloqueo cubre esa franja? Sin horas, bloquea el día completo. */
const blockCovers = (b: Pick<SpaceBlock, 'from' | 'to' | 'startTime' | 'endTime'>, date: string, start: string, end: string) =>
  date >= b.from && date <= b.to && (!b.startTime || !b.endTime || overlaps(b.startTime, b.endTime, start, end))
const isBlocked = (spaceId: string, date: string, start: string, end: string) =>
  db.blocks.some((b) => b.spaceId === spaceId && blockCovers(b, date, start, end))
const affectedBy = (block: Pick<SpaceBlock, 'spaceId' | 'from' | 'to' | 'startTime' | 'endTime'>) =>
  db.reservations.filter((r) => r.spaceId === block.spaceId && ACTIVE.includes(r.status) && blockCovers(block, r.date, r.start, r.end))
const when = (r: Pick<Reservation, 'date' | 'start'>) => `${fmt(r.date, "d 'de' MMMM")}, ${fmtTime(r.start)}`

function cellState(space: Space, date: string, start: string, end: string): CellState {
  if (space.status !== 'Activo' || date < today() || start < space.openTime || end > space.closeTime) return 'Cerrado'
  // Horario de oficina: 12:00–14:00 cerrado de lunes a viernes; sábados solo 8:00–12:00; domingo cerrado.
  if (!isOfficeSlot(parseISO(date).getDay(), start, end)) return 'Cerrado'
  if (isBlocked(space.id, date, start, end)) return 'Bloqueado'
  if (activeReservations(space.id, date).some((r) => overlaps(r.start, r.end, start, end))) return 'Reservado'
  return 'Disponible'
}

const getSpace = (id: string) => {
  const s = db.spaces.find((x) => x.id === id)
  if (!s) throw new Error('Espacio no encontrado')
  return s
}
const getReservation = (id: string) => {
  const r = db.reservations.find((x) => x.id === id)
  if (!r) throw new Error('Reserva no encontrada')
  return r
}

function assertFree(space: Space, date: string, start: string, end: string, ignoreId?: string) {
  if (space.status !== 'Activo') throw new Error('Este espacio no está disponible para reservas.')
  if (date < today()) throw new Error('No se pueden reservar fechas pasadas.')
  if (end <= start) throw new Error('La hora de finalización debe ser posterior a la de inicio.')
  if (start < space.openTime || end > space.closeTime) throw new Error(`El espacio funciona de ${space.openTime} a ${space.closeTime}.`)
  if (!isOfficeSlot(parseISO(date).getDay(), start, end)) {
    throw new Error('El horario debe estar dentro del horario de oficina: lunes a viernes 8:00–12:00 y 14:00–18:00; sábados 8:00–12:00.')
  }
  if (isBlocked(space.id, date, start, end)) throw new Error('El espacio está bloqueado en ese horario.')
  if (activeReservations(space.id, date, ignoreId).some((r) => overlaps(r.start, r.end, start, end))) {
    throw coded('El horario ya no está disponible. Elige otra franja.', 'SCHEDULE_CONFLICT')
  }
}

/** Error con el `error_code` del backend (las páginas lo leen con `errorCodeOf`). */
const coded = (message: string, code: string) => Object.assign(new Error(message), { code })

export const spacesService: ISpacesService = {
  async list() {
    await delay(200)
    return clone(db.spaces)
  },
  async save(space) {
    await delay()
    if (space.id) {
      const existing = getSpace(space.id)
      Object.assign(existing, space)
      return clone(existing)
    }
    const created: Space = {
      id: nextId('s'),
      kind: 'Sala de estudio',
      location: 'Biblioteca piso 1',
      description: '',
      capacity: 10,
      photo: '',
      openTime: '08:00',
      closeTime: '18:00',
      status: 'Activo',
      features: [],
      ...space,
    }
    db.spaces.push(created)
    return clone(created)
  },
  async remove(id) {
    await delay()
    const space = getSpace(id)
    if (db.reservations.some((r) => r.spaceId === id) || db.blocks.some((b) => b.spaceId === id)) {
      throw new Error('No se puede eliminar el espacio porque tiene reservas o bloqueos. Cámbialo a Inactivo para que deje de ofrecerse.')
    }
    db.spaces = db.spaces.filter((s) => s !== space)
  },
  async getWeek(spaceId, weekStart) {
    await delay(250)
    const space = getSpace(spaceId)
    const week: Record<string, Record<string, CellState>> = {}
    for (let i = 0; i < WEEK_DAYS; i++) {
      const date = addDaysISO(weekStart, i)
      week[date] = Object.fromEntries(SPACE_SLOTS.map(([s, e]) => [slotKey(s, e), cellState(space, date, s, e)]))
    }
    return week
  },
  async getMonth(spaceId, month) {
    await delay(250)
    const space = getSpace(spaceId)
    const first = parseISO(`${month}-01`)
    const result: Record<string, CellState> = {}
    for (const d of eachDayOfInterval({ start: startOfMonth(first), end: endOfMonth(first) })) {
      const date = toISODate(d)
      const states = SPACE_SLOTS.map(([s, e]) => cellState(space, date, s, e))
      result[date] = states.includes('Disponible')
        ? 'Disponible'
        : states.includes('Bloqueado')
          ? 'Bloqueado'
          : states.includes('Reservado')
            ? 'Reservado'
            : 'Cerrado'
    }
    return result
  },
  async listReservations(filter) {
    await delay()
    return clone(
      db.reservations
        .filter((r) => !filter?.userId || r.requesterId === filter.userId)
        .sort((a, b) => `${b.date}${b.start}`.localeCompare(`${a.date}${a.start}`)),
    )
  },
  async getReservation(id) {
    await delay(200)
    const r = db.reservations.find((x) => x.id === id)
    if (!r) throw new Error('Reserva no encontrada')
    return clone(r)
  },
  async createReservation(requesterId, payload) {
    await delay(700)
    const space = getSpace(payload.spaceId)
    const requester = db.users.find((u) => u.id === (payload.onBehalfOf ?? requesterId))
    if (!requester) throw new Error('Solicitante no encontrado')
    // Solo docentes y administrativos reservan; el personal que reserva a nombre de otro no exige la anticipación.
    if (requester.userType === 'Estudiante') throw coded('Los espacios los reservan docentes y administrativos, no estudiantes.', 'USER_TYPE_NOT_ALLOWED')
    if (!payload.onBehalfOf && payload.date >= today() && payload.date < addDaysISO(today(), db.settings.minNoticeDays)) {
      throw coded(`La reserva se pide con al menos ${db.settings.minNoticeDays} días de anticipación.`, 'TOO_SOON')
    }
    // La capacidad ya no limita: los asistentes son solo informativos.
    if (payload.attendees < 1) {
      throw new Error('Indica al menos 1 asistente.')
    }
    assertFree(space, payload.date, payload.start, payload.end)
    const now = new Date().toISOString()
    const byStaff = !!payload.onBehalfOf
    const res: Reservation = {
      id: nextId('RS'),
      spaceId: space.id,
      spaceName: space.name,
      requesterId: requester.id,
      requesterName: requester.name,
      date: payload.date,
      start: payload.start,
      end: payload.end,
      purpose: payload.purpose,
      attendees: payload.attendees,
      // Toda reserva queda Pendiente: la aprueba el gestor de espacios.
      status: 'Pendiente',
      history: [{ at: now, by: byStaff ? 'Personal de Biblioteca' : requester.name, action: byStaff ? 'Reserva creada por el personal' : 'Solicitud creada' }],
    }
    db.reservations.unshift(res)
    pushRequest({
      id: res.id,
      userId: requester.id,
      kind: 'espacio',
      title: `Reserva: ${space.name}`,
      status: res.status,
      createdAt: now,
      updatedAt: now,
      scheduledFor: res.date,
      detail: `${res.purpose} · ${res.attendees} personas`,
    })
    notify(requester.id, 'creada', { servicio: space.name, fecha: when(res) }, '/mi-espacio/reservas')
    return clone(res)
  },
  async cancelOwn(id, reason) {
    const r = getReservation(id)
    if (!['Pendiente', 'Aprobada'].includes(r.status)) throw new Error('Esta reserva ya no se puede cancelar.')
    return spacesService.decide(id, { action: 'cancelar', reason: reason || 'Cancelada por el usuario.' }, r.requesterName)
  },
  async decide(id, decision, by) {
    await delay(400)
    const r = getReservation(id)
    const at = new Date().toISOString()
    switch (decision.action) {
      case 'aprobar':
        r.status = 'Aprobada'
        r.history.push({ at, by, action: 'Aprobada' })
        syncRequest(id, 'Aprobada')
        notify(r.requesterId, 'aprobada', { servicio: r.spaceName, fecha: when(r) }, '/mi-espacio/reservas')
        break
      case 'rechazar':
        r.status = 'Rechazada'
        r.history.push({ at, by, action: 'Rechazada', reason: decision.reason })
        syncRequest(id, 'Rechazada', decision.reason)
        notify(r.requesterId, 'rechazada', { servicio: r.spaceName, fecha: when(r), motivo: decision.reason }, '/mi-espacio/reservas')
        break
      case 'cancelar':
        r.status = 'Cancelada'
        r.history.push({ at, by, action: 'Cancelada', reason: decision.reason })
        syncRequest(id, 'Cancelada', decision.reason)
        notify(r.requesterId, 'cancelada', { servicio: r.spaceName, fecha: when(r), motivo: decision.reason }, '/mi-espacio/reservas')
        break
      case 'modificar': {
        const next = { date: r.date, start: r.start, end: r.end, ...decision.patch }
        assertFree(getSpace(r.spaceId), next.date, next.start, next.end, r.id)
        Object.assign(r, next)
        r.history.push({ at, by, action: 'Modificada', reason: decision.reason })
        syncRequest(id, r.status)
        notify(r.requesterId, 'modificada', { servicio: r.spaceName, fecha: when(r), motivo: decision.reason }, '/mi-espacio/reservas')
        break
      }
    }
    return clone(r)
  },
  async listBlocks() {
    await delay(200)
    return clone(db.blocks)
  },
  async previewBlock(block) {
    await delay(200)
    return { affected: clone(affectedBy(block)) }
  },
  async createBlock(block, cancelAffected) {
    await delay(500)
    const created = { id: nextId('b'), ...block }
    if (cancelAffected) {
      const at = new Date().toISOString()
      for (const r of affectedBy(block)) {
        r.status = 'Cancelada'
        r.history.push({ at, by: 'Personal de Biblioteca', action: 'Cancelada por bloqueo institucional', reason: block.reason })
        syncRequest(r.id, 'Cancelada', `Bloqueo institucional: ${block.reason}`)
        notify(r.requesterId, 'bloqueo', { servicio: r.spaceName, fecha: when(r), motivo: block.reason }, '/mi-espacio/reservas')
      }
    }
    db.blocks.unshift(created)
    return clone(created)
  },
  async suggestAlternatives(spaceId, date, limit = 4) {
    await delay(200)
    const space = getSpace(spaceId)
    const out: SlotSuggestion[] = []
    for (let i = 0; i < 28 && out.length < limit; i++) {
      const day = addDaysISO(date < today() ? today() : date, i)
      for (const [start, end] of SPACE_SLOTS) {
        if (cellState(space, day, start, end) === 'Disponible') out.push({ date: day, start, end })
        if (out.length >= limit) break
      }
    }
    return out
  },
  async removeBlock(id) {
    await delay(200)
    db.blocks = db.blocks.filter((b) => b.id !== id)
  },
}
