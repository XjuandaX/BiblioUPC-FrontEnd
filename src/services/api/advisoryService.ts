import { eachDayOfInterval, endOfMonth, parseISO, startOfMonth } from 'date-fns'
import type { IAdvisoryService } from '../contracts'
import type { AdvisorySlot, AdvisoryTopic, Appointment, CellState, Modality } from '@/types'
import { ALL_ADVISORY_TIMES, advisoryStartTimes } from '@/config/schedule'
import { addDaysISO, mondayOf, toISODate } from '@/utils/dates'
import { ApiError, http } from './http'
import { notAvailable } from './authService'
import { MODALITY_FROM_BACKEND, dowFromBackend, dowToBackend, hhmm, numId } from './shared'

// ---------------------------------------------------------------- temas y jornadas (HU-13)

interface BackendTopic {
  id: number
  name: string
  description: string
  is_active?: boolean
}
interface BackendSchedule {
  id: number
  topic: number
  facilitator: string
  facilitator_name: string
  days: number[]
  start_date: string
  end_date: string
  start_time: string
  end_time: string
  slot_duration: number
  capacity: number
  modality: 'IN_PERSON' | 'VIRTUAL' | 'HYBRID'
  is_active: boolean
}
interface BackendException {
  id: number
  date: string
  exception_type: 'FULL_DAY' | 'PARTIAL'
}

const MORNING: [string, string] = ['08:00', '12:00']
const AFTERNOON: [string, string] = ['14:00', '18:00']

const modalitiesOf = (m: BackendSchedule['modality']): Modality[] => (m === 'HYBRID' ? ['Presencial', 'Virtual'] : [MODALITY_FROM_BACKEND[m]])
const modalityToBackend = (list: Modality[]): BackendSchedule['modality'] => (list.length > 1 ? 'HYBRID' : list[0] === 'Virtual' ? 'VIRTUAL' : 'IN_PERSON')

/** Franjas de oficina que ninguna jornada del tema cubre → "<díaSemana>-<HH:mm>" (el portal las muestra como bloqueadas). */
function blockedFrom(schedules: BackendSchedule[]): string[] {
  const blocked: string[] = []
  for (let dow = 1; dow <= 6; dow++) {
    for (const time of advisoryStartTimes(dow)) {
      const end = `${String(Number(time.slice(0, 2)) + 1).padStart(2, '0')}:00`
      const covered = schedules.some((s) => s.days.includes(dowToBackend(dow)) && hhmm(s.start_time) <= time && hhmm(s.end_time) >= end)
      if (!covered) blocked.push(`${dow}-${time}`)
    }
  }
  return blocked
}

/** Inverso: a partir de las franjas bloqueadas, los días que se atienden en la mañana y en la tarde. */
function daysOf(blocked: string[], block: [string, string]): number[] {
  const out: number[] = []
  for (let dow = 1; dow <= 6; dow++) {
    const times = advisoryStartTimes(dow).filter((t) => t >= block[0] && t < block[1])
    if (times.some((t) => !blocked.includes(`${dow}-${t}`))) out.push(dowToBackend(dow))
  }
  return out
}

const publicTopic = (t: BackendTopic): AdvisoryTopic => ({
  id: String(t.id),
  name: t.name,
  description: t.description,
  icon: 'headset',
  facilitatorId: '',
  facilitatorName: '',
  blockedSlots: [],
  capacity: 1,
  modalities: ['Presencial', 'Virtual'],
  validFrom: '',
  validTo: '',
  exceptions: [],
  active: t.is_active ?? true,
})

const withSchedules = (t: BackendTopic, schedules: BackendSchedule[], exceptions: string[]): AdvisoryTopic => {
  const first = schedules[0]
  return {
    ...publicTopic(t),
    facilitatorId: first?.facilitator ?? '',
    facilitatorName: first?.facilitator_name ?? '',
    capacity: first?.capacity ?? 1,
    modalities: first ? modalitiesOf(first.modality) : ['Presencial', 'Virtual'],
    validFrom: first ? first.start_date : '',
    validTo: first ? first.end_date : '',
    blockedSlots: schedules.length ? blockedFrom(schedules) : [],
    exceptions,
  }
}

const exceptionsOf = (scheduleId: number) => http.all<BackendException>(`/advisories/manage/schedules/${scheduleId}/exceptions/`)

/** Ajusta las jornadas del tema (mañana y tarde) a lo que el administrador configuró. */
async function syncSchedules(topicId: number, topic: Partial<AdvisoryTopic>) {
  if (!topic.facilitatorId || !topic.validFrom || !topic.validTo) return
  const blocked = topic.blockedSlots ?? []
  const existing = (await http.all<BackendSchedule>('/advisories/manage/schedules/', { topic: topicId })).sort((a, b) => hhmm(a.start_time).localeCompare(hhmm(b.start_time)))
  const wanted = [
    { block: MORNING, days: daysOf(blocked, MORNING) },
    { block: AFTERNOON, days: daysOf(blocked, AFTERNOON) },
  ]
  const common = {
    topic: topicId,
    facilitator: topic.facilitatorId,
    start_date: topic.validFrom,
    end_date: topic.validTo,
    slot_duration: 60,
    capacity: topic.capacity ?? 1,
    modality: modalityToBackend(topic.modalities?.length ? topic.modalities : ['Presencial']),
    is_active: topic.active ?? true,
  }
  const touched: BackendSchedule[] = []
  for (const w of wanted) {
    const current = existing.find((s) => hhmm(s.start_time) === w.block[0])
    if (!w.days.length) {
      if (current) await http.delete(`/advisories/manage/schedules/${current.id}/`)
      continue
    }
    const body = { ...common, days: w.days, start_time: w.block[0], end_time: w.block[1] }
    touched.push(current ? await http.patch<BackendSchedule>(`/advisories/manage/schedules/${current.id}/`, body) : await http.post<BackendSchedule>('/advisories/manage/schedules/', body))
  }
  // Excepciones: fechas completas sin atención.
  if (topic.exceptions) {
    for (const schedule of touched) {
      const current = await exceptionsOf(schedule.id)
      for (const date of topic.exceptions) {
        if (!current.some((e) => e.date === date) && date >= schedule.start_date && date <= schedule.end_date) {
          await http.post(`/advisories/manage/schedules/${schedule.id}/exceptions/`, { date, exception_type: 'FULL_DAY' })
        }
      }
      for (const e of current) if (!topic.exceptions.includes(e.date)) await http.delete(`/advisories/manage/schedules/${schedule.id}/exceptions/${e.id}/`)
    }
  }
}

// ---------------------------------------------------------------- franjas y citas (HU-14, HU-15)

interface BackendSlot {
  id: number
  date: string
  start_time: string
  end_time: string
  free: number
}

const slotsBetween = async (topicId: string, from: string, to: string) =>
  (await http.get<{ slots: BackendSlot[] }>(`/advisories/topics/${numId(topicId)}/slots/`, { query: { from, to } })).slots

interface BackendAppointment {
  id: number
  status: string
  topic: string
  facilitator?: string
  date: string
  start_time: string
  modality: 'IN_PERSON' | 'VIRTUAL' | 'HYBRID'
  need_description?: string
  requester?: string
  requester_email?: string
  requester_program?: string
  attended?: boolean | null
  result?: string
}

function appointmentStatus(status: string, attended?: boolean | null): Appointment['status'] {
  if (status === 'REJECTED') return 'Rechazada'
  if (status === 'CANCELLED') return 'Cancelada'
  if (status === 'COMPLETED') return attended === false ? 'Inasistencia' : 'Completada'
  return 'Agendada'
}

const toAppointment = (a: BackendAppointment, mine: boolean): Appointment => ({
  id: `AS-${a.id}`,
  topicId: '',
  topicName: a.topic,
  facilitatorId: '',
  date: a.date,
  time: hhmm(a.start_time),
  modality: a.modality ? MODALITY_FROM_BACKEND[a.modality] : 'Presencial',
  requesterId: '',
  requesterName: mine ? '' : (a.requester ?? ''),
  requesterProgram: a.requester_program ?? '',
  requesterEmail: a.requester_email ?? '',
  need: a.need_description ?? '',
  status: appointmentStatus(a.status, a.attended),
  result: a.result || undefined,
})

/** Semanas de la agenda del facilitador que se consultan: la anterior y las próximas ocho. */
const AGENDA_WEEKS = { back: 1, ahead: 8 }

/**
 * Citas de la agenda en las semanas que cubren [from, to]. El listado de `/advisories/agenda/` no trae la necesidad
 * ni la asistencia: se consulta el detalle de cada cita. El id del tema se busca por nombre (lo necesita "Cambiar fecha").
 * `scope=all` es la propuesta para que el administrador vea todas las citas; si el backend no lo reconoce, lo ignora.
 */
async function agendaBetween(from: string, to: string, all: boolean) {
  const weeks: string[] = []
  for (let w = mondayOf(from); w <= to; w = addDaysISO(w, 7)) weeks.push(w)
  const [results, topics] = await Promise.all([
    Promise.all(weeks.map((date) => http.get<{ appointments: BackendAppointment[] }>('/advisories/agenda/', { query: { view: 'week', date, ...(all ? { scope: 'all' } : {}) } }))),
    http.all<BackendTopic>('/advisories/topics/', undefined, false).catch(() => [] as BackendTopic[]),
  ])
  const list = results.flatMap((r) => r.appointments).filter((a) => a.date >= from && a.date <= to)
  const detailed = await Promise.all(list.map((a) => http.get<BackendAppointment>(`/advisories/agenda/appointments/${a.id}/`).catch(() => a)))
  const topicId = new Map(topics.map((t) => [t.name, String(t.id)]))
  return detailed
    .map((a) => ({ ...toAppointment(a, false), topicId: topicId.get(a.topic) ?? '' }))
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
}

/** Acciones del personal sobre una cita que el backend todavía no expone (responden 404/405). */
async function staffAction(id: string, action: 'reschedule' | 'reject', body: object, what: string) {
  try {
    return toAppointment(await http.post<BackendAppointment>(`/advisories/agenda/appointments/${numId(id)}/${action}/`, body), false)
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 405)) throw notAvailable(what)
    throw e
  }
}

/** Completa cada tema con sus jornadas y sus excepciones de día completo. */
const topicsWithSchedules = (topics: BackendTopic[], schedules: BackendSchedule[]) =>
  Promise.all(
    topics.map(async (t) => {
      const own = schedules.filter((s) => s.topic === t.id)
      const exceptions = [...new Set((await Promise.all(own.map((s) => exceptionsOf(s.id)))).flat().filter((e) => e.exception_type === 'FULL_DAY').map((e) => e.date))]
      return withSchedules(t, own, exceptions)
    }),
  )

export const advisoryService: IAdvisoryService = {
  async listTopics(onlyActive) {
    if (onlyActive) {
      const topics = await http.all<BackendTopic>('/advisories/topics/', undefined, false)
      return topics.map(publicTopic)
    }
    const [topics, schedules] = await Promise.all([http.all<BackendTopic>('/advisories/manage/topics/'), http.all<BackendSchedule>('/advisories/manage/schedules/')])
    return topicsWithSchedules(topics, schedules)
  },

  async listTopicsPage(query) {
    const [page, schedules] = await Promise.all([http.page<BackendTopic>('/advisories/manage/topics/', query), http.all<BackendSchedule>('/advisories/manage/schedules/')])
    return { items: await topicsWithSchedules(page.items, schedules), count: page.count }
  },

  async saveTopic(topic) {
    const body = { name: topic.name, ...(topic.description !== undefined ? { description: topic.description } : {}), ...(topic.active !== undefined ? { is_active: topic.active } : {}) }
    const saved = topic.id ? await http.patch<BackendTopic>(`/advisories/manage/topics/${numId(topic.id)}/`, body) : await http.post<BackendTopic>('/advisories/manage/topics/', body)
    await syncSchedules(saved.id, topic)
    const schedules = await http.all<BackendSchedule>('/advisories/manage/schedules/', { topic: saved.id })
    const exceptions = [...new Set((await Promise.all(schedules.map((s) => exceptionsOf(s.id)))).flat().filter((e) => e.exception_type === 'FULL_DAY').map((e) => e.date))]
    return withSchedules(saved, schedules, exceptions)
  },

  async getSlots(topicId, weekStart) {
    const slots = await slotsBetween(topicId, weekStart, addDaysISO(weekStart, 5))
    const free = new Set(slots.map((s) => `${s.date}|${hhmm(s.start_time)}`))
    const out: AdvisorySlot[] = []
    for (let i = 0; i < 6; i++) {
      const date = addDaysISO(weekStart, i)
      for (const time of ALL_ADVISORY_TIMES) out.push({ date, time, state: free.has(`${date}|${time}`) ? 'Disponible' : 'No disponible' })
    }
    return out
  },

  async getMonth(topicId, month) {
    const first = startOfMonth(parseISO(`${month}-01`))
    const days = eachDayOfInterval({ start: first, end: endOfMonth(first) }).map(toISODate)
    const slots = await slotsBetween(topicId, days[0], days[days.length - 1])
    const withRoom = new Set(slots.map((s) => s.date))
    return Object.fromEntries(days.map((d) => [d, (withRoom.has(d) ? 'Disponible' : 'Cerrado') as CellState]))
  },

  async book(_userId, payload) {
    const slots = await slotsBetween(payload.topicId, payload.date, payload.date)
    const slot = slots.find((s) => hhmm(s.start_time) === payload.time)
    if (!slot) throw new ApiError('Esa franja ya no está disponible. Elige otra.', 409)
    const created = await http.post<BackendAppointment>('/advisories/appointments/', { slot: slot.id, need_description: payload.need })
    return { ...toAppointment(created, true), topicId: payload.topicId, modality: payload.modality }
  },

  async listAppointments(filter) {
    if (filter?.agenda || filter?.facilitatorId) {
      const start = mondayOf(new Date())
      return agendaBetween(addDaysISO(start, -7 * AGENDA_WEEKS.back), addDaysISO(start, 7 * (AGENDA_WEEKS.ahead + 1) - 1), !filter.facilitatorId)
    }
    const list = await http.all<BackendAppointment>('/advisories/appointments/')
    return list.map((a) => toAppointment(a, true))
  },

  listAgenda(from, to, facilitatorId) {
    return agendaBetween(from, to, !facilitatorId)
  },

  async rescheduleAsStaff(id, target, reason) {
    // El backend pide el id de la franja: se busca entre las del tema de la cita.
    const current = (await http.get<BackendAppointment>(`/advisories/agenda/appointments/${numId(id)}/`)).topic
    const topic = (await http.all<BackendTopic>('/advisories/topics/', undefined, false)).find((t) => t.name === current)
    if (!topic) throw new ApiError('No se encontró el tema de la cita.', 404)
    const slot = (await slotsBetween(String(topic.id), target.date, target.date)).find((s) => hhmm(s.start_time) === target.time)
    if (!slot) throw new ApiError('Esa franja no está disponible. Elige otra.', 409)
    return staffAction(id, 'reschedule', { slot: slot.id, reason: reason ?? '' }, 'Cambiar la fecha de una cita desde la agenda')
  },

  rejectAppointment(id, reason) {
    return staffAction(id, 'reject', { reason }, 'Rechazar una cita desde la agenda')
  },

  async recordResult(id, result) {
    return toAppointment(await http.post<BackendAppointment>(`/advisories/agenda/appointments/${numId(id)}/record/`, { attended: true, result }), false)
  },

  async markNoShow(id, note) {
    return toAppointment(await http.post<BackendAppointment>(`/advisories/agenda/appointments/${numId(id)}/record/`, { attended: false, result: note ?? '' }), false)
  },

  async cancelAppointment(id) {
    return toAppointment(await http.post<BackendAppointment>(`/advisories/appointments/${numId(id)}/cancel/`, {}), true)
  },

  async reschedule(id, target) {
    // La nueva franja se busca entre las del mismo tema (el backend pide el id de la franja).
    const mine = await http.all<BackendAppointment>('/advisories/appointments/')
    const current = mine.find((a) => a.id === numId(id))
    const topics = await http.all<BackendTopic>('/advisories/topics/', undefined, false)
    const topic = topics.find((t) => t.name === current?.topic)
    if (!topic) throw new ApiError('No se encontró el tema de la cita.', 404)
    const slot = (await slotsBetween(String(topic.id), target.date, target.date)).find((s) => hhmm(s.start_time) === target.time)
    if (!slot) throw new ApiError('Esa franja no está disponible. Elige otra.', 409)
    return toAppointment(await http.post<BackendAppointment>(`/advisories/appointments/${numId(id)}/reschedule/`, { slot: slot.id }), true)
  },
}
