import { eachDayOfInterval, endOfMonth, parseISO, startOfMonth } from 'date-fns'
import type { ISpacesService } from '../contracts'
import type { CellState, Reservation, Space, SpaceBlock, SpaceStatus, SlotSuggestion } from '@/types'
import { API_URL } from '@/config/env'
import { SPACE_SLOTS, officeBlocks, slotKey } from '@/config/schedule'
import { addDaysISO, toISODate, today } from '@/utils/dates'
import { ApiError, http, tokenStore } from './http'
import { absoluteUrl, dowToBackend, hhmm, numId, requestStatus, type BackendHistoryEntry } from './shared'

// ---------------------------------------------------------------- espacios (HU-16)

interface BackendSchedule {
  id: number
  day_of_week: number
  start_time: string
  end_time: string
}
interface BackendSpace {
  id: number
  name: string
  description: string
  capacity: number
  photo: string | null
  status?: 'ACTIVE' | 'MAINTENANCE' | 'INACTIVE'
  requires_approval?: boolean
  schedules?: (BackendSchedule & { is_active?: boolean })[]
}

const STATUS_FROM_BACKEND: Record<string, SpaceStatus> = { ACTIVE: 'Activo', MAINTENANCE: 'En mantenimiento', INACTIVE: 'Inactivo' }
const STATUS_TO_BACKEND: Record<SpaceStatus, string> = { Activo: 'ACTIVE', 'En mantenimiento': 'MAINTENANCE', Inactivo: 'INACTIVE' }

const toSpace = (s: BackendSpace): Space => {
  const active = (s.schedules ?? []).filter((x) => x.is_active !== false)
  const opens = active.map((x) => hhmm(x.start_time)).sort()
  const closes = active.map((x) => hhmm(x.end_time)).sort()
  return {
    id: String(s.id),
    name: s.name,
    kind: 'Espacio de la Biblioteca',
    description: s.description,
    capacity: s.capacity,
    minCapacity: 1,
    photo: absoluteUrl(s.photo, API_URL ?? ""),
    openTime: opens[0] ?? '08:00',
    closeTime: closes[closes.length - 1] ?? '18:00',
    status: STATUS_FROM_BACKEND[s.status ?? 'ACTIVE'] ?? 'Activo',
    features: s.requires_approval === false ? ['Reserva con aprobación automática'] : [],
    floor: '',
  }
}

/** Foto nueva (data URL del formulario) → archivo para enviar como multipart. */
async function toFormData(body: Record<string, unknown>, photo: string) {
  const form = new FormData()
  Object.entries(body).forEach(([k, v]) => v !== undefined && form.append(k, String(v)))
  form.append('photo', await (await fetch(photo)).blob(), 'espacio.jpg')
  return form
}

/** Horario de la Biblioteca: se crea al registrar un espacio para que aparezca con disponibilidad. */
const defaultSchedules = () => {
  const out: { day_of_week: number; start_time: string; end_time: string }[] = []
  for (let dow = 1; dow <= 6; dow++) {
    for (const [start, end] of officeBlocks(dow)) out.push({ day_of_week: dowToBackend(dow), start_time: start, end_time: end })
  }
  return out
}

// ---------------------------------------------------------------- disponibilidad (HU-17)

interface BackendDay {
  date: string
  is_open: boolean
  slots: { start: string; end: string; state: 'available' | 'reserved' | 'blocked' }[]
}
interface BackendAvailability {
  days: BackendDay[]
}

const availability = (spaceId: string, view: 'week' | 'month', date: string) =>
  http.get<BackendAvailability>(`/spaces/${numId(spaceId)}/availability/`, { query: { view, date }, auth: false })

/** Estado de una franja de 2 h del portal a partir de las franjas que devuelve el backend. */
function cellOf(day: BackendDay | undefined, start: string, end: string): CellState {
  if (!day?.is_open) return 'Cerrado'
  const inside = day.slots.filter((s) => hhmm(s.start) < end && hhmm(s.end) > start)
  if (inside.length === 0) return 'Cerrado'
  if (inside.some((s) => s.state === 'blocked')) return 'Bloqueado'
  if (inside.some((s) => s.state === 'reserved')) return 'Reservado'
  return 'Disponible'
}

const dayState = (day: BackendDay): CellState => {
  const states = SPACE_SLOTS.map(([s, e]) => cellOf(day, s, e))
  return states.includes('Disponible') ? 'Disponible' : states.includes('Bloqueado') ? 'Bloqueado' : states.includes('Reservado') ? 'Reservado' : 'Cerrado'
}

// ---------------------------------------------------------------- reservas (HU-18, HU-19)

interface BackendReservation {
  id: number
  request_id: number
  status: string
  space: { id: number; name: string } | number
  space_name?: string
  date: string
  start_time: string
  end_time: string
  purpose: string
  estimated_attendees: number
  requester?: { id: string; full_name: string; email: string }
  created_at?: string
}

const toReservation = (r: BackendReservation, requesterId = ''): Reservation => {
  const space = typeof r.space === 'object' ? r.space : { id: r.space, name: r.space_name ?? '' }
  return {
    id: `RS-${r.id}`,
    spaceId: String(space.id),
    spaceName: space.name,
    requesterId: r.requester?.id ?? requesterId,
    requesterName: r.requester?.full_name ?? '',
    date: r.date,
    start: hhmm(r.start_time),
    end: hhmm(r.end_time),
    purpose: r.purpose,
    attendees: r.estimated_attendees,
    status: requestStatus(r.status),
    history: r.created_at ? [{ at: r.created_at, by: r.requester?.full_name ?? '', action: 'Solicitud creada' }] : [],
  }
}

/** Detalle de una reserva propia en `/me/requests/<id>/` (el radicado del usuario usa el id de la solicitud). */
interface MyReservationDetail {
  id: number
  status: string
  details: { space?: string; date?: string; start_time?: string; end_time?: string; purpose?: string; estimated_attendees?: number }
  history: BackendHistoryEntry[]
}

/** "Mis reservas": las reservas de espacio del usuario, con su historial. */
async function myReservations(userId: string): Promise<Reservation[]> {
  const list = await http.all<{ id: number }>('/me/requests/', { service: 'SPACE_RESERVATION' })
  const details = await Promise.all(list.map((r) => http.get<MyReservationDetail>(`/me/requests/${r.id}/`)))
  return details.map((d) => ({
    id: `ES-${d.id}`,
    spaceId: '',
    spaceName: d.details.space ?? '',
    requesterId: userId,
    requesterName: '',
    date: d.details.date ?? '',
    start: hhmm(d.details.start_time),
    end: hhmm(d.details.end_time),
    purpose: d.details.purpose ?? '',
    attendees: d.details.estimated_attendees ?? 0,
    status: requestStatus(d.status),
    history: d.history.map((h) => ({ at: h.created_at, by: h.changed_by ?? '', action: h.new_status_display, reason: h.reason || undefined })),
  }))
}

/** Reserva creada o cancelada por su solicitante: se identifica con el id de la solicitud, como en "Mis solicitudes". */
const ownReservation = (r: BackendReservation, requesterId = '') => ({ ...toReservation(r, requesterId), id: `ES-${r.request_id}` })

/**
 * El backend aún no lista los bloqueos (solo permite crearlos). Los creados desde este navegador se recuerdan.
 * TODO (backend): GET /spaces/blocks/ y DELETE /spaces/blocks/<id>/.
 */
const BLOCKS_KEY = 'biblioteca.spaceBlocks'
const readBlocks = (): SpaceBlock[] => {
  try {
    return JSON.parse(localStorage.getItem(BLOCKS_KEY) ?? '[]') as SpaceBlock[]
  } catch {
    return []
  }
}
const writeBlocks = (list: SpaceBlock[]) => {
  try {
    localStorage.setItem(BLOCKS_KEY, JSON.stringify(list))
  } catch {
    /* sin almacenamiento */
  }
}

const overlaps = (aStart: string, aEnd: string, bStart: string, bEnd: string) => aStart < bEnd && aEnd > bStart

export const spacesService: ISpacesService = {
  async list() {
    // El personal ve todos los espacios (también inactivos); el público, solo los activos.
    if (tokenStore.get()) {
      try {
        return (await http.all<BackendSpace>('/spaces/manage/')).map(toSpace)
      } catch (e) {
        if (!(e instanceof ApiError) || (e.status !== 403 && e.status !== 401)) throw e
      }
    }
    const res = await http.get<{ spaces: BackendSpace[] }>('/spaces/', { auth: false })
    return res.spaces.map(toSpace)
  },

  async save(space) {
    const body: Record<string, unknown> = { name: space.name }
    if (space.description !== undefined) body.description = space.description
    if (space.capacity !== undefined) body.capacity = space.capacity
    const newPhoto = space.photo?.startsWith('data:') ? space.photo : ''

    let saved: BackendSpace
    if (space.id) {
      const url = `/spaces/manage/${numId(space.id)}/`
      saved = await http.patch<BackendSpace>(url, newPhoto ? await toFormData(body, newPhoto) : body)
    } else {
      saved = await http.post<BackendSpace>('/spaces/manage/', newPhoto ? await toFormData(body, newPhoto) : body)
      await Promise.all(defaultSchedules().map((s) => http.post(`/spaces/manage/${saved.id}/schedules/`, s)))
    }
    // El cambio de estado tiene su propio endpoint; `confirm` acepta el aviso de reservas futuras afectadas.
    const current = STATUS_FROM_BACKEND[saved.status ?? 'ACTIVE'] ?? 'Activo'
    if (space.status && space.status !== current) {
      await http.post(`/spaces/manage/${saved.id}/status/`, { status: STATUS_TO_BACKEND[space.status], confirm: true })
    }
    const fresh = await http.get<BackendSpace>(`/spaces/manage/${saved.id}/`)
    return toSpace(fresh)
  },

  async getWeek(spaceId, weekStart) {
    const res = await availability(spaceId, 'week', weekStart)
    const byDate = new Map(res.days.map((d) => [d.date, d]))
    const week: Record<string, Record<string, CellState>> = {}
    for (let i = 0; i < 6; i++) {
      const date = addDaysISO(weekStart, i)
      week[date] = Object.fromEntries(SPACE_SLOTS.map(([s, e]) => [slotKey(s, e), cellOf(byDate.get(date), s, e)]))
    }
    return week
  },

  async getMonth(spaceId, month) {
    const res = await availability(spaceId, 'month', `${month}-01`)
    const result: Record<string, CellState> = {}
    const byDate = new Map(res.days.map((d) => [d.date, d]))
    for (const d of eachDayOfInterval({ start: startOfMonth(parseISO(`${month}-01`)), end: endOfMonth(parseISO(`${month}-01`)) })) {
      const date = toISODate(d)
      const day = byDate.get(date)
      result[date] = day ? dayState(day) : 'Cerrado'
    }
    return result
  },

  async listReservations(filter) {
    if (filter?.userId) return myReservations(filter.userId)
    const list = await http.all<BackendReservation>('/spaces/manage/reservations/')
    return list.map((r) => toReservation(r)).sort((a, b) => `${b.date}${b.start}`.localeCompare(`${a.date}${a.start}`))
  },

  async createReservation(requesterId, payload) {
    const common = {
      space: numId(payload.spaceId),
      date: payload.date,
      start_time: payload.start,
      end_time: payload.end,
      purpose: payload.purpose,
      estimated_attendees: payload.attendees,
    }
    if (payload.onBehalfOf) {
      // El personal registra la reserva a nombre de otra persona (identificada por su correo).
      const users = await http.all<{ id: string; email: string }>('/users/')
      const email = users.find((u) => u.id === payload.onBehalfOf)?.email ?? payload.onBehalfOf
      const created = await http.post<BackendReservation>('/spaces/manage/reservations/', { ...common, requester_email: email })
      return toReservation(created, payload.onBehalfOf)
    }
    return ownReservation(await http.post<BackendReservation>('/spaces/reservations/', common), requesterId)
  },

  async cancelOwn(id, reason) {
    return ownReservation(await http.post<BackendReservation>(`/spaces/reservations/${numId(id)}/cancel/`, { reason: reason ?? '' }))
  },

  async decide(id, decision) {
    const pk = numId(id)
    const base = `/spaces/manage/reservations/${pk}`
    let detail: BackendReservation
    switch (decision.action) {
      case 'aprobar':
        detail = await http.post<BackendReservation>(`${base}/approve/`, {})
        break
      case 'rechazar':
        detail = await http.post<BackendReservation>(`${base}/reject/`, { reason: decision.reason })
        break
      case 'cancelar':
        detail = await http.post<BackendReservation>(`${base}/cancel/`, { reason: decision.reason })
        break
      case 'modificar':
        detail = await http.patch<BackendReservation>(`${base}/`, {
          ...(decision.patch.date ? { date: decision.patch.date } : {}),
          ...(decision.patch.start ? { start_time: decision.patch.start } : {}),
          ...(decision.patch.end ? { end_time: decision.patch.end } : {}),
          reason: decision.reason,
        })
        break
    }
    return toReservation(detail)
  },

  async listBlocks() {
    return readBlocks()
  },

  /** Calcula las reservas afectadas sin crear nada (el endpoint de bloqueos crea al primer intento si nada choca). */
  async previewBlock(block) {
    const list = await http.all<BackendReservation>('/spaces/manage/reservations/', { space: numId(block.spaceId), date_from: block.from, date_to: block.to })
    const affected = list
      .map((r) => toReservation(r))
      .filter((r) => ['Pendiente', 'Aprobada', 'En revisión'].includes(r.status))
      .filter((r) => !block.startTime || !block.endTime || overlaps(r.start, r.end, block.startTime, block.endTime))
    return { affected }
  },

  async createBlock(block, cancelAffected) {
    const created = await http.post<{ id: number }>('/spaces/blocks/', {
      space: numId(block.spaceId),
      start_date: block.from,
      end_date: block.to,
      start_time: block.startTime || null,
      end_time: block.endTime || null,
      reason: block.reason,
      confirm: cancelAffected,
    })
    const saved: SpaceBlock = { ...block, id: `B-${created.id}` }
    writeBlocks([saved, ...readBlocks()])
    return saved
  },

  async removeBlock() {
    throw new ApiError('Quitar bloqueos todavía no está disponible en el sistema. Comunícate con el equipo de backend.', 501)
  },

  async suggestAlternatives(spaceId, date, limit = 4) {
    const out: SlotSuggestion[] = []
    const first = date < today() ? today() : date
    let cursor = parseISO(first)
    for (let m = 0; m < 3 && out.length < limit; m++) {
      const res = await availability(spaceId, 'month', toISODate(cursor))
      for (const day of res.days) {
        if (day.date < first) continue
        for (const [start, end] of SPACE_SLOTS) {
          if (cellOf(day, start, end) === 'Disponible') out.push({ date: day.date, start, end })
          if (out.length >= limit) return out
        }
      }
      cursor = parseISO(addDaysISO(toISODate(endOfMonth(cursor)), 1))
    }
    return out
  },
}
