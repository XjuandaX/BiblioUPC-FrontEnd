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
  /** Aún no existen en el backend; si los agrega con estos nombres, el portal los usa directamente. */
  kind?: string
  location?: string
}

const STATUS_FROM_BACKEND: Record<string, SpaceStatus> = { ACTIVE: 'Activo', MAINTENANCE: 'En mantenimiento', INACTIVE: 'Inactivo' }
const STATUS_TO_BACKEND: Record<SpaceStatus, string> = { Activo: 'ACTIVE', 'En mantenimiento': 'MAINTENANCE', Inactivo: 'INACTIVE' }

/**
 * Tipo y ubicación de cada espacio. El backend aún no tiene esos campos (`kind`, `location`), así que mientras
 * tanto se guardan en el parámetro general `space-catalog` como JSON { "<id del espacio>": { kind, location } }.
 * Los parámetros solo los lee el administrador: el público y el resto del personal no ven tipo ni ubicación
 * hasta que el backend agregue los campos.
 */
const META_CODE = 'space-catalog'
type SpaceMeta = Record<string, { kind?: string; location?: string }>

async function readMeta(): Promise<SpaceMeta | null> {
  try {
    const p = await http.get<{ value: string }>(`/config/parameters/${META_CODE}/`)
    return JSON.parse(p.value) as SpaceMeta
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return {}
    // Sin permiso o valor ilegible: se sigue sin tipo ni ubicación (y no se sobrescribe).
    return null
  }
}

async function writeMeta(id: number, entry: { kind?: string; location?: string } | null) {
  const current = await readMeta()
  if (current === null) return
  const next = { ...current }
  if (entry) next[String(id)] = entry
  else delete next[String(id)]
  const value = JSON.stringify(next)
  try {
    await http.patch(`/config/parameters/${META_CODE}/`, { value })
  } catch (e) {
    if (!(e instanceof ApiError) || e.status !== 404) throw e
    await http.post('/config/parameters/', { code: META_CODE, value, data_type: 'STRING', description: 'Tipo y ubicación de cada espacio (temporal, hasta que el backend tenga esos campos).' })
  }
}

const toSpace = (s: BackendSpace, meta: SpaceMeta | null = null): Space => {
  const active = (s.schedules ?? []).filter((x) => x.is_active !== false)
  const opens = active.map((x) => hhmm(x.start_time)).sort()
  const closes = active.map((x) => hhmm(x.end_time)).sort()
  const extra = meta?.[String(s.id)]
  return {
    id: String(s.id),
    name: s.name,
    kind: s.kind || extra?.kind || 'Espacio de la Biblioteca',
    location: s.location || extra?.location || '',
    description: s.description,
    capacity: s.capacity,
    photo: absoluteUrl(s.photo, API_URL ?? ""),
    openTime: opens[0] ?? '08:00',
    closeTime: closes[closes.length - 1] ?? '18:00',
    status: STATUS_FROM_BACKEND[s.status ?? 'ACTIVE'] ?? 'Activo',
    features: s.requires_approval === false ? ['Reserva con aprobación automática'] : [],
  }
}

/** Foto nueva (data URL del formulario) → archivo para enviar como multipart. */
async function toFormData(body: Record<string, unknown>, photo: string) {
  const form = new FormData()
  Object.entries(body).forEach(([k, v]) => v !== undefined && form.append(k, String(v)))
  form.append('photo', await (await fetch(photo)).blob(), 'espacio.jpg')
  return form
}

/**
 * Horario del espacio a partir de su apertura y cierre. Se parte del horario de oficina de la Biblioteca
 * (lunes a viernes 8–12 y 14–18, sábado 8–12): de lunes a viernes la apertura y el cierre mueven el inicio
 * del primer bloque y el fin del último (se conserva el cierre del mediodía); el sábado solo se recorta.
 */
const schedulesFor = (open = '08:00', close = '18:00') => {
  const out: { day_of_week: number; start_time: string; end_time: string }[] = []
  for (let dow = 1; dow <= 6; dow++) {
    const blocks = officeBlocks(dow)
    const ranges = dow <= 5 ? blocks.map(([s, e], i) => [i === 0 ? open : s, i === blocks.length - 1 ? close : e]) : blocks
    for (const [s, e] of ranges) {
      const start = s < open ? open : s
      const end = e > close ? close : e
      if (start < end) out.push({ day_of_week: dowToBackend(dow), start_time: start, end_time: end })
    }
  }
  return out
}

/** Deja los horarios del espacio iguales a `wanted`: borra los que sobran y crea los que faltan. */
async function syncSchedules(spaceId: number, wanted: ReturnType<typeof schedulesFor>) {
  const base = `/spaces/manage/${spaceId}/schedules/`
  const current = await http.all<BackendSchedule & { is_active?: boolean }>(base)
  const key = (s: { day_of_week: number; start_time: string; end_time: string }) => `${s.day_of_week}|${hhmm(s.start_time)}|${hhmm(s.end_time)}`
  const wantedKeys = new Set(wanted.map(key))
  const kept = new Set<string>()
  for (const s of current) {
    if (s.is_active !== false && wantedKeys.has(key(s)) && !kept.has(key(s))) kept.add(key(s))
    else await http.delete(`${base}${s.id}/`)
  }
  for (const s of wanted.filter((x) => !kept.has(key(x)))) await http.post(base, s)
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

/** Detalle de la bandeja del personal: agrega quién la registró y el historial de estados. */
interface BackendReservationDetail extends BackendReservation {
  created_by?: string | null
  history?: BackendHistoryEntry[]
}

/** Una entrada del historial del backend. La primera (sin estado anterior) es la creación de la solicitud. */
const historyEvent = (h: BackendHistoryEntry) => ({
  at: h.created_at,
  by: h.changed_by ?? 'Sistema',
  action: h.previous_status ? h.new_status_display : 'Solicitud creada',
  reason: h.reason || undefined,
})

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
        const [spaces, meta] = await Promise.all([http.all<BackendSpace>('/spaces/manage/'), readMeta()])
        return spaces.map((s) => toSpace(s, meta))
      } catch (e) {
        if (!(e instanceof ApiError) || (e.status !== 403 && e.status !== 401)) throw e
      }
    }
    const res = await http.get<{ spaces: BackendSpace[] }>('/spaces/', { auth: false })
    return res.spaces.map((s) => toSpace(s))
  },

  async save(space) {
    // `kind` y `location` se envían por si el backend ya los tiene; si no, los ignora y se guardan en `space-catalog`.
    const body: Record<string, unknown> = { name: space.name }
    if (space.description !== undefined) body.description = space.description
    if (space.capacity !== undefined) body.capacity = space.capacity
    if (space.kind !== undefined) body.kind = space.kind
    if (space.location !== undefined) body.location = space.location
    const newPhoto = space.photo?.startsWith('data:') ? space.photo : ''
    // `photo: null` quita la fotografía de un espacio existente.
    if (space.id && space.photo === '') body.photo = null

    let saved: BackendSpace
    if (space.id) {
      const url = `/spaces/manage/${numId(space.id)}/`
      saved = await http.patch<BackendSpace>(url, newPhoto ? await toFormData(body, newPhoto) : body)
      // Los horarios solo se tocan si cambió la apertura o el cierre.
      const before = toSpace(saved)
      if ((space.openTime && space.openTime !== before.openTime) || (space.closeTime && space.closeTime !== before.closeTime)) {
        await syncSchedules(saved.id, schedulesFor(space.openTime ?? before.openTime, space.closeTime ?? before.closeTime))
      }
    } else {
      saved = await http.post<BackendSpace>('/spaces/manage/', newPhoto ? await toFormData(body, newPhoto) : body)
      for (const s of schedulesFor(space.openTime, space.closeTime)) await http.post(`/spaces/manage/${saved.id}/schedules/`, s)
    }
    // El cambio de estado tiene su propio endpoint; `confirm` acepta el aviso de reservas futuras afectadas.
    const current = STATUS_FROM_BACKEND[saved.status ?? 'ACTIVE'] ?? 'Activo'
    if (space.status && space.status !== current) {
      await http.post(`/spaces/manage/${saved.id}/status/`, { status: STATUS_TO_BACKEND[space.status], confirm: true })
    }
    if (saved.kind === undefined && saved.location === undefined && (space.kind !== undefined || space.location !== undefined)) {
      await writeMeta(saved.id, { kind: space.kind, location: space.location })
    }
    const [fresh, meta] = await Promise.all([http.get<BackendSpace>(`/spaces/manage/${saved.id}/`), readMeta()])
    return toSpace(fresh, meta)
  },

  /** El backend responde 400 si el espacio tiene reservas o bloqueos: en ese caso se pasa a Inactivo. */
  async remove(id) {
    await http.delete(`/spaces/manage/${numId(id)}/`)
    await writeMeta(numId(id), null).catch(() => undefined)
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

  /** Detalle con el historial completo de estados (`/spaces/manage/reservations/<id>/`, el mismo id que usan aprobar y rechazar). */
  async getReservation(id) {
    const r = await http.get<BackendReservationDetail>(`/spaces/manage/reservations/${numId(id)}/`)
    const base = toReservation(r)
    if (!r.history?.length) return base
    return { ...base, history: r.history.map(historyEvent) }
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
