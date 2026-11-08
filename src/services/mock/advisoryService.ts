import { eachDayOfInterval, endOfMonth, parseISO, startOfMonth } from 'date-fns'
import type { IAdvisoryService } from '../contracts'
import type { AdvisorySlot, AdvisoryTopic, CellState } from '@/types'
import { addDaysISO, fmt, fmtTime, toISODate, today } from '@/utils/dates'
import { clone, delay, nextId } from '@/utils/misc'
import { ALL_ADVISORY_TIMES, WEEK_DAYS, advisoryStartTimes } from '@/config/schedule'
import { db, pushRequest, syncRequest } from './db'
import { notify } from './notify'
import { matches, paginate } from './paginate'

const taken = (facilitatorId: string, date: string, time: string) =>
  db.appointments.filter((a) => a.facilitatorId === facilitatorId && a.date === date && a.time === time && a.status !== 'Cancelada' && a.status !== 'Rechazada').length

/** ¿El tema atiende esta franja? Debe estar en horario de oficina, vigente, activo y no bloqueada por el administrador. */
function offered(topic: AdvisoryTopic, date: string, time: string) {
  const dow = parseISO(date).getDay()
  return (
    topic.active &&
    date >= today() &&
    date >= topic.validFrom &&
    date <= topic.validTo &&
    !topic.exceptions.includes(date) &&
    advisoryStartTimes(dow).includes(time) &&
    !topic.blockedSlots.includes(`${dow}-${time}`)
  )
}

function slotState(topic: AdvisoryTopic, date: string, time: string): AdvisorySlot['state'] {
  if (!offered(topic, date, time)) return 'No disponible'
  return taken(topic.facilitatorId, date, time) >= topic.capacity ? 'Ocupado' : 'Disponible'
}

const getTopic = (id: string) => {
  const t = db.topics.find((x) => x.id === id)
  if (!t) throw new Error('Tema no encontrado')
  return t
}

const getAppointment = (id: string) => {
  const a = db.appointments.find((x) => x.id === id)
  if (!a) throw new Error('Cita no encontrada')
  return a
}

/** Cancelar o reprogramar exige un tiempo mínimo antes de la sesión (Parámetros generales). */
function assertNotice(a: { date: string; time: string }, verb: 'cancelar' | 'reprogramar') {
  const hours = (new Date(`${a.date}T${a.time}`).getTime() - Date.now()) / 3600_000
  const min = db.settings.minHoursToCancel
  if (hours < min) throw new Error(`Solo puedes ${verb} hasta ${min} hora(s) antes de la sesión.`)
}

const whenOf = (a: { date: string; time: string }) => `${fmt(a.date, "d 'de' MMMM")}, ${fmtTime(a.time)}`

export const advisoryService: IAdvisoryService = {
  async listTopics(onlyActive) {
    await delay(200)
    return clone(db.topics.filter((t) => !onlyActive || t.active))
  },
  async listTopicsPage(query) {
    await delay(200)
    return clone(paginate(db.topics.filter((t) => matches(query.search, t.name)), query))
  },
  async saveTopic(topic) {
    await delay()
    if (topic.id) {
      Object.assign(getTopic(topic.id), topic)
      return clone(getTopic(topic.id))
    }
    const created: AdvisoryTopic = {
      id: nextId('t'),
      description: '',
      icon: 'headset',
      facilitatorId: 'u-fac',
      facilitatorName: 'Andrés Quintero',
      blockedSlots: [],
      capacity: 1,
      modalities: ['Virtual'],
      validFrom: today(),
      validTo: addDaysISO(today(), 90),
      exceptions: [],
      active: true,
      ...topic,
    }
    db.topics.push(created)
    return clone(created)
  },
  async getSlots(topicId, weekStart) {
    await delay(250)
    const topic = getTopic(topicId)
    const slots: AdvisorySlot[] = []
    for (let i = 0; i < WEEK_DAYS; i++) {
      const date = addDaysISO(weekStart, i)
      for (const time of ALL_ADVISORY_TIMES) {
        slots.push({ date, time, state: slotState(topic, date, time) })
      }
    }
    return slots
  },
  async getMonth(topicId, month) {
    await delay(250)
    const topic = getTopic(topicId)
    const first = parseISO(`${month}-01`)
    const result: Record<string, CellState> = {}
    for (const d of eachDayOfInterval({ start: startOfMonth(first), end: endOfMonth(first) })) {
      const date = toISODate(d)
      const states = advisoryStartTimes(d.getDay()).map((t) => slotState(topic, date, t))
      result[date] = states.includes('Disponible') ? 'Disponible' : states.includes('Ocupado') ? 'Reservado' : 'Cerrado'
    }
    return result
  },
  async book(userId, payload) {
    await delay(700)
    const user = db.users.find((u) => u.id === userId)
    const topic = getTopic(payload.topicId)
    if (!user) throw new Error('Datos inválidos')
    if (slotState(topic, payload.date, payload.time) !== 'Disponible') {
      throw new Error('Esa franja ya no está disponible. Elige otra.')
    }
    const appt = {
      id: nextId('AS'),
      topicId: topic.id,
      topicName: topic.name,
      facilitatorId: topic.facilitatorId,
      date: payload.date,
      time: payload.time,
      modality: payload.modality,
      requesterId: user.id,
      requesterName: user.name,
      requesterProgram: `${payload.program} (${payload.faculty})`,
      requesterEmail: user.email,
      need: payload.need,
      status: 'Agendada' as const,
    }
    db.appointments.unshift(appt)
    const now = new Date().toISOString()
    pushRequest({
      id: appt.id,
      userId,
      kind: 'asesoria',
      title: `Asesoría: ${topic.name}`,
      status: 'Aprobada',
      createdAt: now,
      updatedAt: now,
      scheduledFor: payload.date,
      detail: `${payload.modality} · ${payload.time} · ${payload.need}`,
    })
    return clone(appt)
  },
  async listAppointments(filter) {
    await delay()
    return clone(
      db.appointments
        .filter((a) => (!filter?.facilitatorId || a.facilitatorId === filter.facilitatorId) && (!filter?.userId || a.requesterId === filter.userId))
        .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)),
    )
  },
  async listAgenda(from, to, facilitatorId) {
    await delay(250)
    return clone(
      db.appointments
        .filter((a) => a.date >= from && a.date <= to && (!facilitatorId || a.facilitatorId === facilitatorId))
        .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)),
    )
  },
  async rescheduleAsStaff(id, target, reason) {
    await delay(500)
    const a = getAppointment(id)
    if (a.status !== 'Agendada') throw new Error('Solo se puede cambiar la fecha de una cita agendada.')
    if (a.date === target.date && a.time === target.time) throw new Error('Elige una franja distinta a la actual.')
    if (slotState(getTopic(a.topicId), target.date, target.time) !== 'Disponible') throw new Error('Esa franja ya no está disponible. Elige otra.')
    a.date = target.date
    a.time = target.time
    a.reason = reason?.trim() || undefined
    const req = db.requests.find((r) => r.id === id)
    if (req) req.scheduledFor = target.date
    syncRequest(id, 'Aprobada', 'Fecha cambiada por el personal de la Biblioteca.')
    notify(a.requesterId, 'modificada', { servicio: `Asesoría: ${a.topicName}`, fecha: whenOf(a), motivo: reason?.trim() || 'La Biblioteca cambió la fecha y hora de tu cita.' })
    return clone(a)
  },
  async rejectAppointment(id, reason) {
    await delay(400)
    const a = getAppointment(id)
    if (a.status !== 'Agendada') throw new Error('Esta cita ya no se puede rechazar.')
    a.status = 'Rechazada'
    a.reason = reason
    syncRequest(id, 'Rechazada', reason)
    notify(a.requesterId, 'rechazada', { servicio: `Asesoría: ${a.topicName}`, fecha: whenOf(a), motivo: reason })
    return clone(a)
  },
  async markNoShow(id, note) {
    await delay()
    const a = getAppointment(id)
    a.status = 'Inasistencia'
    a.result = note?.trim() || 'El solicitante no se presentó a la cita.'
    syncRequest(id, 'Completada', 'Inasistencia registrada por el facilitador.')
    return clone(a)
  },
  async cancelAppointment(id) {
    await delay(400)
    const a = getAppointment(id)
    if (a.status !== 'Agendada') throw new Error('Esta cita ya no se puede cancelar.')
    assertNotice(a, 'cancelar')
    a.status = 'Cancelada'
    syncRequest(id, 'Cancelada', 'Cancelada por el usuario.')
    notify(a.requesterId, 'cancelada', { servicio: `Asesoría: ${a.topicName}`, fecha: whenOf(a), motivo: 'Cancelada por el usuario' })
    return clone(a)
  },
  async reschedule(id, target) {
    await delay(500)
    const a = getAppointment(id)
    if (a.status !== 'Agendada') throw new Error('Esta cita ya no se puede reprogramar.')
    assertNotice(a, 'reprogramar')
    if (a.date === target.date && a.time === target.time) throw new Error('Elige una franja distinta a la actual.')
    if (slotState(getTopic(a.topicId), target.date, target.time) !== 'Disponible') throw new Error('Esa franja ya no está disponible. Elige otra.')
    a.date = target.date
    a.time = target.time
    const req = db.requests.find((r) => r.id === id)
    if (req) req.scheduledFor = target.date
    syncRequest(id, 'Aprobada')
    notify(a.requesterId, 'modificada', { servicio: `Asesoría: ${a.topicName}`, fecha: whenOf(a), motivo: 'Reprogramada por el usuario' })
    return clone(a)
  },
  async recordResult(id, result) {
    await delay()
    const a = db.appointments.find((x) => x.id === id)
    if (!a) throw new Error('Cita no encontrada')
    a.result = result
    a.status = 'Completada'
    syncRequest(id, 'Completada')
    return clone(a)
  },
}
