import type { ITabletsService } from '../contracts'
import type { TabletIncident, TabletLoan } from '@/types'
import { isOfficeSlot } from '@/config/schedule'
import { fmtTime, overlaps, today } from '@/utils/dates'
import { clone, delay, nextId } from '@/utils/misc'
import { parseISO } from 'date-fns'
import { db, pushRequest, syncRequest } from './db'
import { notify } from './notify'
import { matches, paginate } from './paginate'

/** Préstamos que ocupan un equipo: reservados, entregados o vencidos sin devolver. */
const HOLDING = ['Reservada', 'Entregada', 'Vencida']

const operational = () => db.tablets.filter((t) => t.status !== 'En mantenimiento' && t.status !== 'Dañada' && t.status !== 'Dada de baja').length

function availabilityOf(date: string, start: string, end: string, ignoreId?: string) {
  const booked = db.loans.filter((l) => HOLDING.includes(l.status) && l.date === date && l.id !== ignoreId && overlaps(l.start, l.end, start, end)).length
  const total = operational()
  return { total, available: Math.max(0, total - booked) }
}

const getLoan = (id: string) => {
  const l = db.loans.find((x) => x.id === id)
  if (!l) throw new Error('Préstamo no encontrado')
  return l
}

/**
 * Revisión de vencimientos (HU-24). En el backend será una tarea programada; aquí corre cada vez que se consultan los préstamos.
 * Marca como vencidos los entregados que pasaron su hora límite y avisa al usuario y a los responsables (una sola vez).
 */
function reviewOverdue() {
  const now = Date.now()
  for (const loan of db.loans.filter((l) => l.status === 'Entregada' && new Date(`${l.date}T${l.end}`).getTime() < now)) {
    loan.status = 'Vencida'
    syncRequest(loan.id, 'En revisión', 'Préstamo vencido: devuelve el equipo en el mostrador.')
    if (loan.overdueNotified) continue
    loan.overdueNotified = true
    const limit = `${loan.date} ${fmtTime(loan.end)}`
    notify(loan.userId, 'vencido', { servicio: `la tablet ${loan.tabletCode ?? ''}`.trim(), fecha: limit, motivo: 'Devuélvela lo antes posible en el mostrador.' }, '/mi-espacio/solicitudes')
    for (const staff of db.users.filter((u) => u.role === 'administrador' || (u.role === 'facilitador' && u.areas.includes('tablets')))) {
      notify(staff.id, 'vencido', { servicio: `la tablet ${loan.tabletCode ?? ''} prestada a ${loan.userName}`, fecha: limit, motivo: 'Revisa la pestaña "Vencidos e incidencias".' }, '/biblioteca/prestamos')
    }
  }
}

/** En la demostración un préstamo tiene novedad si venció o se devolvió con novedad (ver `listIncidents`). */
const hasIncident = (l: TabletLoan) => l.status === 'Vencida' || !!l.overdueNotified || l.return?.condition === 'Con novedad'

export const tabletsService: ITabletsService = {
  async list() {
    await delay(200)
    return clone(db.tablets)
  },
  async save(tablet) {
    await delay()
    if (tablet.id) {
      const existing = db.tablets.find((t) => t.id === tablet.id)
      if (!existing) throw new Error('Tablet no encontrada')
      Object.assign(existing, tablet)
      return clone(existing)
    }
    if (db.tablets.some((t) => t.code === tablet.code)) throw new Error('Ya existe una tablet con ese código interno.')
    const created = { id: nextId('tb'), serial: '', model: '', accessories: [], status: 'Disponible' as const, ...tablet }
    db.tablets.push(created)
    return clone(created)
  },
  async setStatus(id, status) {
    await delay(200)
    const t = db.tablets.find((x) => x.id === id)
    if (!t) throw new Error('Tablet no encontrada')
    t.status = status
    return clone(t)
  },

  async availability(date, start, end) {
    await delay(150)
    return availabilityOf(date, start, end)
  },

  async requestLoan(userId, payload) {
    await delay(600)
    const user = db.users.find((u) => u.id === userId)
    if (!user) throw new Error('Usuario no encontrado')
    if (payload.date < today()) throw new Error('No se pueden reservar fechas pasadas.')
    if (payload.end <= payload.start) throw new Error('La hora final debe ser posterior a la inicial.')
    if (!isOfficeSlot(parseISO(payload.date).getDay(), payload.start, payload.end)) throw new Error('El horario debe estar dentro del horario de atención de la Biblioteca.')
    if (db.loans.some((l) => l.userId === userId && l.date === payload.date && HOLDING.includes(l.status))) throw new Error('Ya tienes un préstamo de tablet para ese día.')
    if (availabilityOf(payload.date, payload.start, payload.end).available < 1) throw new Error('Ya no quedan tablets disponibles en esa franja. Elige otra.')

    const now = new Date().toISOString()
    const loan: TabletLoan = { id: nextId('TB'), userId, userName: user.name, ...payload, status: 'Reservada', createdAt: now }
    db.loans.unshift(loan)
    pushRequest({ id: loan.id, userId, kind: 'tablet', title: 'Préstamo de tablet', status: 'Aprobada', createdAt: now, updatedAt: now, scheduledFor: loan.date, detail: `${fmtTime(loan.start)} – ${fmtTime(loan.end)}` })
    notify(userId, 'creada', { servicio: 'Préstamo de tablet', fecha: `${loan.date}, ${fmtTime(loan.start)}` })
    return clone(loan)
  },

  async listLoans(filter) {
    await delay(200)
    reviewOverdue()
    return clone(
      db.loans
        .filter((l) => !filter?.userId || l.userId === filter.userId)
        .sort((a, b) => `${b.date}${b.start}`.localeCompare(`${a.date}${a.start}`)),
    )
  },

  async listLoansPage(query) {
    await delay(200)
    reviewOverdue()
    const rows = db.loans
      .filter((l) => (!query.status?.length || query.status.includes(l.status)) && (query.hasIncident === undefined || hasIncident(l) === query.hasIncident) && matches(query.search, l.id, l.userName, l.tabletCode))
      .sort((a, b) => `${b.date}${b.start}`.localeCompare(`${a.date}${a.start}`))
    return clone(paginate(rows, query))
  },

  async cancelLoan(id) {
    await delay(300)
    const loan = getLoan(id)
    if (loan.status !== 'Reservada') throw new Error('Solo se puede cancelar un préstamo que aún no ha sido entregado.')
    loan.status = 'Cancelada'
    syncRequest(id, 'Cancelada', 'Cancelada por el usuario.')
    notify(loan.userId, 'cancelada', { servicio: 'Préstamo de tablet', fecha: `${loan.date}, ${fmtTime(loan.start)}`, motivo: 'Cancelada por el usuario' })
    return clone(loan)
  },

  async cancelLoanAsStaff(id, reason) {
    await delay(300)
    const loan = getLoan(id)
    if (loan.status !== 'Reservada') throw new Error('Solo se puede cancelar un préstamo que aún no ha sido entregado.')
    loan.status = 'Cancelada'
    syncRequest(id, 'Cancelada', reason)
    notify(loan.userId, 'cancelada', { servicio: 'Préstamo de tablet', fecha: `${loan.date}, ${fmtTime(loan.start)}`, motivo: reason })
    return clone(loan)
  },

  async registerDelivery(id, data) {
    await delay(500)
    const loan = getLoan(id)
    if (loan.status !== 'Reservada') throw new Error('Este préstamo ya no está pendiente de entrega.')
    const tablet = db.tablets.find((t) => t.id === data.tabletId)
    if (!tablet) throw new Error('Selecciona la tablet que se entrega.')
    if (tablet.status !== 'Disponible') throw new Error(`La tablet ${tablet.code} no está disponible (${tablet.status}).`)
    tablet.status = 'Prestada'
    loan.status = 'Entregada'
    loan.tabletId = tablet.id
    loan.tabletCode = tablet.code
    loan.delivery = { at: new Date().toISOString(), by: data.by, accessories: data.accessories, condition: data.condition, notes: data.notes?.trim() || undefined }
    syncRequest(id, 'Aprobada')
    return clone(loan)
  },

  async registerReturn(id, data) {
    await delay(500)
    const loan = getLoan(id)
    if (loan.status !== 'Entregada' && loan.status !== 'Vencida') throw new Error('Este préstamo no tiene un equipo entregado.')
    if (data.condition === 'Con novedad' && !data.notes?.trim()) throw new Error('Describe la novedad detectada en el equipo.')
    const tablet = db.tablets.find((t) => t.id === loan.tabletId)
    // Con novedad el equipo pasa a mantenimiento hasta que se revise.
    if (tablet) tablet.status = data.condition === 'Con novedad' ? 'En mantenimiento' : 'Disponible'
    loan.status = 'Devuelta'
    loan.return = { at: new Date().toISOString(), by: data.by, condition: data.condition, accessories: data.accessories, notes: data.notes?.trim() || undefined }
    syncRequest(id, 'Completada')
    return clone(loan)
  },

  /** Las novedades se deducen de los préstamos de la demostración: vencidos y devoluciones con novedad. */
  async listIncidents(filter) {
    await delay(250)
    const out: TabletIncident[] = []
    for (const l of db.loans) {
      if (l.status === 'Vencida' || l.overdueNotified) {
        out.push({ id: `${l.id}-v`, loanId: l.id, tabletCode: l.tabletCode, requesterName: l.userName, type: 'OVERDUE', typeLabel: 'Préstamo vencido', description: `No se devolvió antes de las ${fmtTime(l.end)} del ${l.date}.`, createdAt: `${l.date}T${l.end}:00` })
      }
      if (l.return?.condition === 'Con novedad') {
        const missing = (l.delivery?.accessories ?? []).filter((a) => !l.return!.accessories.includes(a))
        const type = /da[ñn]/i.test(l.return.notes ?? '') ? 'DAMAGE' : missing.length ? 'MISSING_ACCESSORY' : 'OTHER'
        const label = { DAMAGE: 'Daño', MISSING_ACCESSORY: 'Accesorio faltante', OTHER: 'Otra' }[type]
        out.push({ id: `${l.id}-r`, loanId: l.id, tabletCode: l.tabletCode, requesterName: l.userName, type, typeLabel: label, description: l.return.notes ?? (missing.length ? `Faltó: ${missing.join(', ')}` : ''), reportedBy: l.return.by, createdAt: l.return.at })
      }
    }
    return clone(
      out
        .filter((i) => (!filter?.type || i.type === filter.type) && (!filter?.from || i.createdAt.slice(0, 10) >= filter.from) && (!filter?.to || i.createdAt.slice(0, 10) <= filter.to))
        .sort((x, y) => y.createdAt.localeCompare(x.createdAt)),
    )
  },
}
