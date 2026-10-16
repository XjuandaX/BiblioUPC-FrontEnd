import { eachDayOfInterval, endOfMonth, parseISO, startOfMonth } from 'date-fns'
import type { IAdvisoryService } from '../contracts'
import type { AdvisorySlot, AdvisoryTopic, CellState } from '@/types'
import { addDaysISO, toISODate, today } from '@/utils/dates'
import { clone, delay, nextId } from '@/utils/misc'
import { ALL_ADVISORY_TIMES, WEEK_DAYS, advisoryStartTimes } from '@/config/schedule'
import { db, pushRequest, syncRequest } from './db'

const taken = (facilitatorId: string, date: string, time: string) =>
  db.appointments.filter((a) => a.facilitatorId === facilitatorId && a.date === date && a.time === time && a.status !== 'Cancelada').length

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

export const advisoryService: IAdvisoryService = {
  async listTopics(onlyActive) {
    await delay(200)
    return clone(db.topics.filter((t) => !onlyActive || t.active))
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
      facilitatorName: 'Facilitador Demo',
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
