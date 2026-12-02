import { requestStatusLabel } from '@/config/requestStatus'
import type { IAdvisoryService } from '../contracts'
import type { AdvisoryTopic, Appointment, AppointmentStatus, EducationLevel } from '@/types'
import { addDaysISO, mondayOf } from '@/utils/dates'
import { http } from './http'
import { MODALITY_FROM_BACKEND, hhmm, numId, toHistory, type BackendHistoryEntry } from './shared'

/**
 * Asesorías (respuestas de la bibliotecóloga, noviembre de 2026). El usuario pide una fecha y hora deseadas y la
 * solicitud queda Pendiente; la Biblioteca la aprueba asignando la fecha real (o la rechaza), el facilitador registra
 * la asistencia y quien la pidió la califica después (`rate/`, backend 2.0.1). Ya no existen jornadas ni franjas (`/slots/` y `/manage/schedules/`).
 */

interface BackendTopic {
  id: number
  name: string
  description: string
  is_active?: boolean
}

interface BackendAppointment {
  id: number
  request_id?: number
  status: string
  status_display?: string
  topic_id?: number
  topic: string
  modality: 'IN_PERSON' | 'VIRTUAL'
  need_description?: string
  desired_date?: string
  desired_time?: string
  scheduled_date?: string | null
  /** En la agenda, la fecha asignada llega como `date`. */
  date?: string | null
  start_time?: string | null
  end_time?: string | null
  facilitator?: string | null
  virtual_link?: string
  education_level?: EducationLevel | ''
  faculty?: string
  program?: string
  semester?: string
  subject?: string
  group_size?: number
  members?: string[]
  contact_phone?: string
  rescheduled_from?: number | null
  created_at?: string
  /** Bandeja: objeto con los datos del solicitante. Agenda: el nombre. */
  requester?: { name: string; email: string; user_type: string; user_type_display?: string; phone: string } | string
  requester_email?: string
  attended?: boolean | null
  quality_rating?: number | null
  quality_comment?: string
  result?: string
  history?: BackendHistoryEntry[]
}

const STATUS: Record<string, AppointmentStatus> = {
  PENDING: 'Pendiente',
  APPROVED: 'Aprobada',
  IN_PROGRESS: 'Aprobada',
  REJECTED: 'Rechazada',
  CANCELLED: 'Cancelada',
  COMPLETED: 'Completada',
}
const STATUS_TO_BACKEND: Record<AppointmentStatus, string> = {
  Pendiente: 'PENDING',
  Aprobada: 'APPROVED',
  Completada: 'COMPLETED',
  Inasistencia: 'COMPLETED',
  Rechazada: 'REJECTED',
  Cancelada: 'CANCELLED',
}

const appointmentStatus = (status: string, attended?: boolean | null): AppointmentStatus =>
  status === 'COMPLETED' && attended === false ? 'Inasistencia' : (STATUS[status] ?? 'Pendiente')

const toTopic = (t: BackendTopic): AdvisoryTopic => ({ id: String(t.id), name: t.name, description: t.description, icon: 'headset', active: t.is_active ?? true })

export const toAppointment = (a: BackendAppointment): Appointment => {
  const requester = typeof a.requester === 'object' && a.requester
    ? { name: a.requester.name, email: a.requester.email, userType: a.requester.user_type_display || a.requester.user_type, phone: a.requester.phone }
    : typeof a.requester === 'string'
      ? { name: a.requester, email: a.requester_email ?? '', userType: '', phone: '' }
      : undefined
  return {
    id: `AS-${a.id}`,
    requestId: a.request_id,
    topicId: a.topic_id ? String(a.topic_id) : '',
    topicName: a.topic,
    statusLabel: requestStatusLabel(a.status, a.status_display ?? a.status),
    status: appointmentStatus(a.status, a.attended),
    modality: MODALITY_FROM_BACKEND[a.modality] ?? 'Presencial',
    need: a.need_description ?? '',
    desiredDate: a.desired_date ?? '',
    desiredTime: hhmm(a.desired_time),
    date: a.scheduled_date ?? a.date ?? '',
    time: hhmm(a.start_time),
    endTime: hhmm(a.end_time),
    facilitatorName: a.facilitator || undefined,
    virtualLink: a.virtual_link || undefined,
    educationLevel: a.education_level || undefined,
    faculty: a.faculty || undefined,
    program: a.program || undefined,
    semester: a.semester || undefined,
    subject: a.subject || undefined,
    groupSize: a.group_size ?? 1,
    members: a.members ?? [],
    contactPhone: a.contact_phone || undefined,
    rescheduledFrom: a.rescheduled_from ? `AS-${a.rescheduled_from}` : undefined,
    requester,
    attended: a.attended,
    qualityRating: a.quality_rating,
    qualityComment: a.quality_comment || undefined,
    result: a.result || undefined,
    createdAt: a.created_at,
    history: a.history ? toHistory(a.history) : undefined,
  }
}

const manage = (id: string) => `/advisories/manage/appointments/${numId(id)}`

export const advisoryService: IAdvisoryService = {
  async listTopics(onlyActive) {
    const topics = onlyActive ? await http.all<BackendTopic>('/advisories/topics/', undefined, false) : await http.all<BackendTopic>('/advisories/manage/topics/')
    return topics.map(toTopic)
  },

  async listTopicsPage(query) {
    const page = await http.page<BackendTopic>('/advisories/manage/topics/', query)
    return { items: page.items.map(toTopic), count: page.count }
  },

  async saveTopic(topic) {
    const body = { name: topic.name, ...(topic.description !== undefined ? { description: topic.description } : {}), ...(topic.active !== undefined ? { is_active: topic.active } : {}) }
    const saved = topic.id ? await http.patch<BackendTopic>(`/advisories/manage/topics/${numId(topic.id)}/`, body) : await http.post<BackendTopic>('/advisories/manage/topics/', body)
    return toTopic(saved)
  },

  async request(p) {
    const created = await http.post<BackendAppointment>('/advisories/appointments/', {
      topic: numId(p.topicId),
      modality: p.modality === 'Virtual' ? 'VIRTUAL' : 'IN_PERSON',
      need_description: p.need.trim(),
      desired_date: p.desiredDate,
      desired_time: p.desiredTime,
      education_level: p.educationLevel,
      faculty: p.faculty,
      program: p.program,
      semester: p.semester,
      subject: p.subject.trim(),
      group_size: p.groupSize,
      members: p.members.map((m) => m.trim()).filter(Boolean),
      contact_phone: p.contactPhone.replace(/\D/g, ''),
      ...(p.campus ? { campus: p.campus } : {}),
      notes: p.notes?.trim() ?? '',
      accept_terms: true,
    })
    return toAppointment(created)
  },

  async listMine() {
    return (await http.all<BackendAppointment>('/advisories/appointments/')).map(toAppointment)
  },

  async cancelMine(id, reason) {
    return toAppointment(await http.post<BackendAppointment>(`/advisories/appointments/${numId(id)}/cancel/`, reason?.trim() ? { reason: reason.trim() } : {}))
  },

  async reschedule(id, target) {
    return toAppointment(await http.post<BackendAppointment>(`/advisories/appointments/${numId(id)}/reschedule/`, { desired_date: target.date, desired_time: target.time }))
  },

  async listInbox({ status, topicId, from, to, ...query }) {
    const page = await http.page<BackendAppointment>('/advisories/manage/appointments/', query, {
      status: status ? STATUS_TO_BACKEND[status] : undefined,
      topic: topicId ? numId(topicId) : undefined,
      from,
      to,
    })
    return { items: page.items.map(toAppointment), count: page.count }
  },

  async getManaged(id) {
    return toAppointment(await http.get<BackendAppointment>(`${manage(id)}/`))
  },

  async approve(id, a) {
    return toAppointment(
      await http.post<BackendAppointment>(`${manage(id)}/approve/`, {
        scheduled_date: a.date,
        start_time: a.start,
        ...(a.end ? { end_time: a.end } : {}),
        ...(a.facilitatorId ? { facilitator: a.facilitatorId } : {}),
        ...(a.virtualLink?.trim() ? { virtual_link: a.virtualLink.trim() } : {}),
        ...(a.reason?.trim() ? { reason: a.reason.trim() } : {}),
      }),
    )
  },

  async reject(id, reason, category) {
    return toAppointment(await http.post<BackendAppointment>(`${manage(id)}/reject/`, { reason, reason_category: category }))
  },

  async cancelAsStaff(id, reason, category) {
    return toAppointment(await http.post<BackendAppointment>(`${manage(id)}/cancel/`, { reason, reason_category: category }))
  },

  /** La agenda se consulta por semanas (lunes a domingo) y se recorta a [from, to]. */
  async listAgenda(from, to) {
    const weeks: string[] = []
    for (let w = mondayOf(from); w <= to; w = addDaysISO(w, 7)) weeks.push(w)
    const results = await Promise.all(weeks.map((date) => http.get<{ appointments: BackendAppointment[] }>('/advisories/agenda/', { query: { view: 'week', date } })))
    return results
      .flatMap((r) => r.appointments)
      .map(toAppointment)
      .filter((a) => a.date >= from && a.date <= to)
      .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
  },

  async getAgendaDetail(id) {
    return toAppointment(await http.get<BackendAppointment>(`/advisories/agenda/appointments/${numId(id)}/`))
  },

  async record(id, data) {
    return toAppointment(await http.post<BackendAppointment>(`/advisories/agenda/appointments/${numId(id)}/record/`, { attended: data.attended, result: data.result }))
  },

  /** 400: no asistió, ya calificó o nota fuera de rango; 409: aún no está finalizada. */
  async rate(id, data) {
    return toAppointment(
      await http.post<BackendAppointment>(`/advisories/appointments/${numId(id)}/rate/`, { quality_rating: data.rating, ...(data.comment?.trim() ? { comment: data.comment.trim() } : {}) }),
    )
  },
}
