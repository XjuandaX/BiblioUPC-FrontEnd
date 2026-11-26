import type { IAdvisoryService } from '../contracts'
import type { AdvisoryTopic, Appointment } from '@/types'
import type { MockAppointment } from '@/mocks/advisories'
import { addDaysISO, fmt, fmtTime, today } from '@/utils/dates'
import { clone, delay, nextId } from '@/utils/misc'
import { db, pushRequest, requestStatusOf, sessionUserId, syncRequest } from './db'
import { notify } from './notify'
import { matches, paginate } from './paginate'

/** Las reglas del backend con sus valores por defecto (en modo demostración no se leen los parámetros). */
const MIN_NOTICE_DAYS = 3
const MAX_GROUP = 5

const getTopic = (id: string) => {
  const t = db.topics.find((x) => x.id === id)
  if (!t) throw new Error('El tema no existe o no está disponible.')
  return t
}
const getAppointment = (id: string) => {
  const a = db.appointments.find((x) => x.id === id)
  if (!a) throw new Error('Solicitud no encontrada.')
  return a
}
/** Sin los datos internos de la demostración (quién la pidió y quién la atiende). */
const out = ({ requesterId: _r, facilitatorId: _f, ...a }: MockAppointment): Appointment => clone(a)
const whenOf = (a: Appointment) => (a.date ? `${fmt(a.date, "d 'de' MMMM")}, ${fmtTime(a.time)}` : `${fmt(a.desiredDate, "d 'de' MMMM")}, ${fmtTime(a.desiredTime)} (deseada)`)

function checkDesiredDate(date: string, time: string) {
  if (date < addDaysISO(today(), MIN_NOTICE_DAYS)) throw new Error(`La asesoría se pide con al menos ${MIN_NOTICE_DAYS} días de anticipación.`)
  const day = new Date(`${date}T00:00`).getDay()
  if (day === 0) throw new Error('Elige un día hábil: la Biblioteca no atiende los domingos.')
  if (time < '08:00' || time > '17:00' || (day === 6 && time > '11:00')) throw new Error('La hora debe estar dentro del horario de atención de la Biblioteca.')
}

/** Aprobada: solo hasta 24 horas antes. Pendiente: en cualquier momento. */
function checkCancelDeadline(a: Appointment, verb: string) {
  if (a.status !== 'Aprobada') return
  const hours = (new Date(`${a.date}T${a.time}`).getTime() - Date.now()) / 3_600_000
  if (hours < db.settings.minHoursToCancel) throw new Error(`Una asesoría aprobada solo se puede ${verb} hasta ${db.settings.minHoursToCancel} horas antes.`)
}

const setStatus = (a: MockAppointment, status: Appointment['status'], reason?: string) => {
  a.status = status
  if (reason) a.reason = reason
  syncRequest(a.id, requestStatusOf(status), reason)
}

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
    const created: AdvisoryTopic = { id: nextId('t'), description: '', icon: 'headset', active: true, ...topic }
    db.topics.push(created)
    return clone(created)
  },

  async request(p) {
    await delay(600)
    const userId = sessionUserId()
    const user = db.users.find((u) => u.id === userId)
    if (!user) throw new Error('Inicia sesión para solicitar una asesoría.')
    const topic = getTopic(p.topicId)
    if (p.groupSize > MAX_GROUP) throw new Error(`Una asesoría es para máximo ${MAX_GROUP} personas; para grupos más grandes solicita una capacitación.`)
    if (p.members.filter((m) => m.trim()).length !== p.groupSize - 1) throw new Error(`Escribe el nombre de cada uno de los otros ${p.groupSize - 1} integrante(s).`)
    checkDesiredDate(p.desiredDate, p.desiredTime)
    const now = new Date().toISOString()
    const a: MockAppointment = {
      id: nextId('AS'),
      requestId: Math.floor(Math.random() * 1e6),
      requesterId: user.id,
      topicId: topic.id,
      topicName: topic.name,
      status: 'Pendiente',
      modality: p.modality,
      need: p.need.trim(),
      desiredDate: p.desiredDate,
      desiredTime: p.desiredTime,
      date: '',
      time: '',
      endTime: '',
      educationLevel: p.educationLevel,
      faculty: p.faculty,
      program: p.program || user.program,
      semester: p.semester || user.semester,
      subject: p.subject,
      groupSize: p.groupSize,
      members: p.members.map((m) => m.trim().toUpperCase()).filter(Boolean),
      contactPhone: p.contactPhone,
      requester: { name: user.name, email: user.email, userType: user.userType ?? '', phone: p.contactPhone || user.phone || '' },
      createdAt: now,
    }
    db.appointments.unshift(a)
    pushRequest({ id: a.id, userId: user.id, kind: 'asesoria', title: `Asesoría: ${topic.name}`, status: 'Pendiente', createdAt: now, updatedAt: now, detail: `${p.modality} · ${p.need}` })
    notify(user.id, 'creada', { servicio: `Asesoría: ${topic.name}`, fecha: whenOf(a) })
    return out(a)
  },

  async listMine() {
    await delay()
    const userId = sessionUserId()
    return db.appointments.filter((a) => a.requesterId === userId).map(out)
  },

  async cancelMine(id, reason) {
    await delay(400)
    const a = getAppointment(id)
    if (a.status !== 'Pendiente' && a.status !== 'Aprobada') throw new Error('Esta solicitud ya no se puede cancelar.')
    checkCancelDeadline(a, 'cancelar')
    setStatus(a, 'Cancelada', reason?.trim() || 'Cancelada por el usuario.')
    notify(a.requesterId, 'cancelada', { servicio: `Asesoría: ${a.topicName}`, fecha: whenOf(a), motivo: a.reason })
    return out(a)
  },

  async reschedule(id, target) {
    await delay(500)
    const a = getAppointment(id)
    if (a.status !== 'Pendiente' && a.status !== 'Aprobada') throw new Error('Esta solicitud ya no se puede reprogramar.')
    checkCancelDeadline(a, 'reprogramar')
    checkDesiredDate(target.date, target.time)
    setStatus(a, 'Cancelada', 'Reprogramada por el usuario.')
    const now = new Date().toISOString()
    const copy: MockAppointment = {
      ...clone(a),
      id: nextId('AS'),
      requestId: Math.floor(Math.random() * 1e6),
      status: 'Pendiente',
      desiredDate: target.date,
      desiredTime: target.time,
      date: '',
      time: '',
      endTime: '',
      facilitatorId: undefined,
      facilitatorName: undefined,
      virtualLink: undefined,
      reason: undefined,
      rescheduledFrom: a.id,
      createdAt: now,
    }
    db.appointments.unshift(copy)
    pushRequest({ id: copy.id, userId: a.requesterId, kind: 'asesoria', title: `Asesoría: ${a.topicName}`, status: 'Pendiente', createdAt: now, updatedAt: now, detail: `Reprogramación de ${a.id}` })
    return out(copy)
  },

  async listInbox({ status, topicId, from, to, ...query }) {
    await delay(250)
    const list = db.appointments.filter((a) => {
      const day = a.date || a.desiredDate
      return (
        (!status || a.status === status || (status === 'Completada' && a.status === 'Inasistencia')) &&
        (!topicId || a.topicId === topicId) &&
        (!from || day >= from) &&
        (!to || day <= to) &&
        matches(query.search, a.requester?.name, a.requester?.email, a.topicName)
      )
    })
    const page = paginate(list, query)
    return { items: page.items.map(out), count: page.count }
  },

  async getManaged(id) {
    await delay(150)
    const a = getAppointment(id)
    return {
      ...out(a),
      history: [
        { at: a.createdAt ?? new Date().toISOString(), status: 'Pendiente', reason: a.rescheduledFrom ? `Reprogramación de ${a.rescheduledFrom}.` : 'Solicitud creada.' },
        ...(a.status !== 'Pendiente' ? [{ at: new Date().toISOString(), status: a.status, reason: a.reason }] : []),
      ],
    }
  },

  async approve(id, ap) {
    await delay(500)
    const a = getAppointment(id)
    if (a.status !== 'Pendiente') throw new Error('Solo se aprueba una solicitud pendiente.')
    if (ap.date < today()) throw new Error('La fecha asignada debe ser futura.')
    if (a.modality === 'Virtual' && !ap.virtualLink?.trim()) throw new Error('Enlace de la sesión virtual: obligatorio si la asesoría es virtual.')
    const facilitator = db.users.find((u) => u.id === (ap.facilitatorId || sessionUserId()))
    const end = ap.end || `${String(Number(ap.start.slice(0, 2)) + 1).padStart(2, '0')}:${ap.start.slice(3, 5)}`
    const busy = db.appointments.some((x) => x.id !== a.id && x.status === 'Aprobada' && x.facilitatorId === facilitator?.id && x.date === ap.date && x.time < end && ap.start < x.endTime)
    if (busy) throw new Error('El facilitador ya tiene otra asesoría aprobada a esa hora.')
    Object.assign(a, { date: ap.date, time: ap.start, endTime: end, facilitatorId: facilitator?.id, facilitatorName: facilitator?.name, virtualLink: ap.virtualLink?.trim() || undefined })
    setStatus(a, 'Aprobada', ap.reason?.trim() || undefined)
    const req = db.requests.find((r) => r.id === a.id)
    if (req) req.scheduledFor = ap.date
    notify(a.requesterId, 'aprobada', { servicio: `Asesoría: ${a.topicName}`, fecha: whenOf(a) })
    return out(a)
  },

  async reject(id, reason) {
    await delay(400)
    const a = getAppointment(id)
    if (a.status !== 'Pendiente') throw new Error('Solo se rechaza una solicitud pendiente.')
    setStatus(a, 'Rechazada', reason)
    notify(a.requesterId, 'rechazada', { servicio: `Asesoría: ${a.topicName}`, fecha: whenOf(a), motivo: reason })
    return out(a)
  },

  async cancelAsStaff(id, reason) {
    await delay(400)
    const a = getAppointment(id)
    if (a.status !== 'Pendiente' && a.status !== 'Aprobada') throw new Error('Esta solicitud ya no se puede cancelar.')
    setStatus(a, 'Cancelada', reason)
    notify(a.requesterId, 'cancelada', { servicio: `Asesoría: ${a.topicName}`, fecha: whenOf(a), motivo: reason })
    return out(a)
  },

  async listAgenda(from, to) {
    await delay(250)
    const me = sessionUserId()
    return db.appointments
      .filter((a) => a.facilitatorId === me && a.date && a.date >= from && a.date <= to && a.status !== 'Pendiente')
      .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
      .map(out)
  },

  async getAgendaDetail(id) {
    await delay(150)
    return out(getAppointment(id))
  },

  async record(id, data) {
    await delay(400)
    const a = getAppointment(id)
    if (a.status === 'Pendiente' || a.status === 'Cancelada' || a.status === 'Rechazada') throw new Error('Esta asesoría no se puede registrar.')
    if (new Date(`${a.date}T${a.time}`).getTime() > Date.now()) throw new Error('El resultado se registra desde la hora de inicio.')
    a.attended = data.attended
    a.result = data.result.trim() || undefined
    setStatus(a, data.attended ? 'Completada' : 'Inasistencia')
    return out(a)
  },

  async rate(id, data) {
    await delay(300)
    const a = getAppointment(id)
    if (a.status !== 'Completada' && a.status !== 'Inasistencia') throw new Error('La asesoría todavía no ha finalizado.')
    if (!a.attended) throw new Error('Solo se califica una asesoría a la que asististe.')
    if (a.qualityRating) throw new Error('Ya calificaste esta asesoría.')
    if (!Number.isInteger(data.rating) || data.rating < 1 || data.rating > 5) throw new Error('Calificación: debe ser de 1 a 5.')
    a.qualityRating = data.rating
    a.qualityComment = data.comment?.trim() || undefined
    return out(a)
  },
}
