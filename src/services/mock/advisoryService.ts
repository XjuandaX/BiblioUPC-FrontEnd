import { parseISO } from 'date-fns'
import type { IAdvisoryService } from '../contracts'
import type { AdvisorySlot } from '@/types'
import { addDaysISO, minutesToTime, timeToMinutes, today } from '@/utils/dates'
import { clone, delay, nextId } from '@/utils/misc'
import { WEEK_DAYS } from '@/config/schedule'
import { db, pushRequest, syncRequest } from './db'

const isTaken = (facilitatorId: string, date: string, time: string, ignoreTopic?: string) =>
  db.appointments.filter(
    (a) => a.facilitatorId === facilitatorId && a.date === date && a.time === time && a.status !== 'Cancelada' && a.topicId !== ignoreTopic,
  ).length

export const advisoryService: IAdvisoryService = {
  async listTopics(onlyActive) {
    await delay(200)
    return clone(db.topics.filter((t) => !onlyActive || t.active))
  },
  async saveTopic(topic) {
    await delay()
    if (topic.id) {
      const existing = db.topics.find((t) => t.id === topic.id)
      if (!existing) throw new Error('Tema no encontrado')
      Object.assign(existing, topic)
      return clone(existing)
    }
    const created = {
      id: nextId('t'),
      description: '',
      icon: 'headset',
      facilitatorId: 'u-fac',
      facilitatorName: 'Facilitador Demo',
      days: [1, 2, 3, 4, 5],
      startTime: '08:00',
      endTime: '12:00',
      slotMinutes: 60,
      capacity: 1,
      modalities: ['Virtual' as const],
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
    await delay(300)
    const topic = db.topics.find((t) => t.id === topicId)
    if (!topic) throw new Error('Tema no encontrado')
    const slots: AdvisorySlot[] = []
    for (let i = 0; i < WEEK_DAYS; i++) {
      const date = addDaysISO(weekStart, i)
      const offered =
        topic.active &&
        topic.days.includes(parseISO(date).getDay()) &&
        date >= topic.validFrom &&
        date <= topic.validTo &&
        date >= today() &&
        !topic.exceptions.includes(date)
      for (let m = timeToMinutes(topic.startTime); m + topic.slotMinutes <= timeToMinutes(topic.endTime); m += topic.slotMinutes) {
        const time = minutesToTime(m)
        let state: AdvisorySlot['state'] = 'No disponible'
        if (offered) {
          const taken = isTaken(topic.facilitatorId, date, time) + 0
          state = taken >= topic.capacity ? 'Ocupado' : 'Disponible'
        }
        slots.push({ date, time, state })
      }
    }
    return slots
  },
  async book(userId, payload) {
    await delay(700)
    const user = db.users.find((u) => u.id === userId)
    const topic = db.topics.find((t) => t.id === payload.topicId)
    if (!user || !topic) throw new Error('Datos inválidos')
    if (isTaken(topic.facilitatorId, payload.date, payload.time) >= topic.capacity) {
      throw new Error('Esa franja acaba de ser reservada. Elige otra.')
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
      requesterProgram: payload.program || user.program,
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
