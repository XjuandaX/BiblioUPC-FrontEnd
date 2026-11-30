import type { ISettingsService } from '../contracts'
import type { AcademicPeriod, EmailEvent, EmailService, EmailSettings, EmailTemplate, GeneralSettings, Holiday, OpeningHour, ServiceLimits } from '@/types'
import { http } from './http'

interface BPeriod { id: number; name: string; start_date: string; end_date: string; is_active: boolean }
interface BHoliday { id: number; date: string; name: string }
interface BSchedule { id: number; day_of_week: number; opening_time: string; closing_time: string; is_active: boolean }
interface BParameter { code: string; value: string }
interface BTemplate { id: number; name: string; event_type: EmailEvent; request_type: EmailService; subject: string; body: string; is_active: boolean }

const toTemplate = (t: BTemplate): EmailTemplate => ({ id: String(t.id), name: t.name, event: t.event_type, service: t.request_type ?? '', subject: t.subject, body: t.body, active: t.is_active })

/** Anticipación común para espacios, asesorías y capacitaciones (reemplaza a `training-min-notice-days`). */
const MIN_NOTICE_CODE = 'min-notice-days'
const REPOSITORY_CODE = 'repository-url'
const CANCEL_HOURS_CODE = 'cancel-min-hours'
/** Valores que usa el backend si el parámetro no existe. */
const DEFAULT_NOTICE_DAYS = 3
const DEFAULT_CANCEL_HOURS = 24

/** Límites administrables: código del parámetro, valor por defecto del backend y descripción para crearlo. */
const LIMITS: Record<keyof ServiceLimits, { code: string; fallback: number; description: string }> = {
  advisoryDurationMinutes: { code: 'advisory-duration-minutes', fallback: 60, description: 'Duración en minutos de una asesoría aprobada sin hora de fin.' },
  advisoryMaxGroup: { code: 'advisory-max-group', fallback: 5, description: 'Personas por asesoría; para grupos más grandes se pide una capacitación.' },
  tabletLoanHours: { code: 'tablet-loan-hours', fallback: 3, description: 'Duración por defecto de un préstamo de tablet, en horas.' },
  tabletMaxLoanHours: { code: 'tablet-max-loan-hours', fallback: 4, description: 'Duración máxima de un préstamo de tablet, en horas.' },
  tabletMaxDaysAhead: { code: 'tablet-max-days-ahead', fallback: 7, description: 'Días máximos de anticipación para pedir una tablet.' },
  tabletPickupMinutes: { code: 'tablet-pickup-minutes', fallback: 60, description: 'Minutos para recoger la tablet antes de que el préstamo se cancele solo.' },
  attendanceQrHours: { code: 'attendance-qr-hours', fallback: 4, description: 'Horas de vigencia del QR de asistencia desde el inicio de la sesión.' },
}
const LIMIT_KEYS = Object.keys(LIMITS) as (keyof ServiceLimits)[]

/** Correo institucional (2.1.0): parámetros de texto. `email-reply-to` no viene creado y se crea al guardarlo. */
const EMAIL: Record<keyof EmailSettings, { code: string; description: string }> = {
  senderName: { code: 'email-sender-name', description: 'Nombre del remitente de los correos automáticos.' },
  replyTo: { code: 'email-reply-to', description: 'Dirección a la que llegan las respuestas de los correos automáticos.' },
  signature: { code: 'email-signature', description: 'Firma al final de cada correo automático.' },
}
const EMAIL_KEYS = Object.keys(EMAIL) as (keyof EmailSettings)[]
const isRemote = (id: string) => /^\d+$/.test(id)
const hhmm = (t: string) => t.slice(0, 5)

// El backend cuenta los días desde el lunes (0); el frontend, desde el domingo (0).
const toJsDay = (backendDay: number) => (backendDay + 1) % 7
const toBackendDay = (jsDay: number) => (jsDay + 6) % 7

interface Remote {
  periods: BPeriod[]
  holidays: BHoliday[]
  schedules: BSchedule[]
  minNoticeDays: number | null
  /** null = el parámetro no existe en el backend. */
  repositoryUrl: string | null
  /** null = el parámetro no existe en el backend. */
  cancelHours: number | null
  /** Todos los parámetros por código (para los límites). */
  parameters: Map<string, string>
}

/** Crea el parámetro si no existe o cambia su valor. */
async function upsertParameter(remote: Map<string, string>, code: string, value: string, description: string, dataType: 'INTEGER' | 'STRING' = 'INTEGER') {
  if (remote.get(code) === value) return
  if (!remote.has(code)) await http.post('/config/parameters/', { code, value, data_type: dataType, description })
  else await http.patch(`/config/parameters/${code}/`, { value })
}

async function fetchRemote(): Promise<Remote> {
  const [periods, holidays, schedules, parameters] = await Promise.all([
    http.all<BPeriod>('/config/periods/'),
    http.all<BHoliday>('/config/holidays/'),
    http.all<BSchedule>('/config/schedules/', undefined, false),
    http.all<BParameter>('/config/parameters/'),
  ])
  const param = parameters.find((p) => p.code === MIN_NOTICE_CODE)
  const repository = parameters.find((p) => p.code === REPOSITORY_CODE)
  const cancelHours = parameters.find((p) => p.code === CANCEL_HOURS_CODE)
  return {
    periods,
    holidays,
    schedules,
    minNoticeDays: param ? Number(param.value) : null,
    repositoryUrl: repository ? repository.value : null,
    cancelHours: cancelHours ? Number(cancelHours.value) : null,
    parameters: new Map(parameters.map((p) => [p.code, p.value])),
  }
}

/** Un horario por día: abre con la primera franja activa y cierra con la última. */
function openingHoursOf(schedules: BSchedule[]): OpeningHour[] {
  return [1, 2, 3, 4, 5, 6, 0].map((day) => {
    const ranges = schedules.filter((s) => s.is_active && toJsDay(s.day_of_week) === day)
    if (!ranges.length) return { day, closed: true, open: '08:00', close: '12:00' }
    return {
      day,
      closed: false,
      open: ranges.map((r) => hhmm(r.opening_time)).sort()[0],
      close: ranges.map((r) => hhmm(r.closing_time)).sort().at(-1)!,
    }
  })
}

function toSettings(r: Remote): GeneralSettings {
  return {
    periods: r.periods.map<AcademicPeriod>((p) => ({ id: String(p.id), name: p.name, start: p.start_date, end: p.end_date, current: p.is_active })),
    holidays: r.holidays.map<Holiday>((h) => ({ id: String(h.id), date: h.date, name: h.name })),
    openingHours: openingHoursOf(r.schedules),
    minNoticeDays: r.minNoticeDays ?? DEFAULT_NOTICE_DAYS,
    repositoryUrl: r.repositoryUrl ?? '',
    minHoursToCancel: r.cancelHours ?? DEFAULT_CANCEL_HOURS,
    limits: Object.fromEntries(LIMIT_KEYS.map((k) => [k, Number(r.parameters.get(LIMITS[k].code) ?? LIMITS[k].fallback)])) as unknown as ServiceLimits,
    email: Object.fromEntries(EMAIL_KEYS.map((k) => [k, r.parameters.get(EMAIL[k].code) ?? ''])) as unknown as EmailSettings,
  }
}

export const settingsService: ISettingsService = {
  rules: () => http.get('/config/rules/', { auth: false }),
  async get() {
    return toSettings(await fetchRemote())
  },

  async save(next) {
    const remote = await fetchRemote()

    // --- Periodos académicos: primero se borra, luego se desactivan, después se activan y se crea.
    const keepIds = new Set(next.periods.filter((p) => isRemote(p.id)).map((p) => p.id))
    for (const p of remote.periods.filter((x) => !keepIds.has(String(x.id)))) await http.delete(`/config/periods/${p.id}/`)
    const periodBody = (p: AcademicPeriod) => ({ name: p.name.trim(), start_date: p.start, end_date: p.end, is_active: p.current })
    const changedPeriods = next.periods.filter((p) => {
      const old = remote.periods.find((x) => String(x.id) === p.id)
      return old && (old.name !== p.name.trim() || old.start_date !== p.start || old.end_date !== p.end || old.is_active !== p.current)
    })
    for (const p of changedPeriods.filter((x) => !x.current)) await http.patch(`/config/periods/${p.id}/`, periodBody(p))
    for (const p of changedPeriods.filter((x) => x.current)) await http.patch(`/config/periods/${p.id}/`, periodBody(p))
    for (const p of next.periods.filter((x) => !isRemote(x.id))) await http.post('/config/periods/', periodBody(p))

    // --- Días festivos
    const keepHolidays = new Set(next.holidays.filter((h) => isRemote(h.id)).map((h) => h.id))
    for (const h of remote.holidays.filter((x) => !keepHolidays.has(String(x.id)))) await http.delete(`/config/holidays/${h.id}/`)
    for (const h of next.holidays.filter((x) => !isRemote(x.id))) await http.post('/config/holidays/', { date: h.date, name: h.name.trim() })

    // --- Horarios: solo se tocan los días que cambiaron (se reemplazan sus franjas por una sola).
    const before = openingHoursOf(remote.schedules)
    for (const h of next.openingHours) {
      const old = before.find((x) => x.day === h.day)
      if (old && old.closed === h.closed && (h.closed || (old.open === h.open && old.close === h.close))) continue
      for (const s of remote.schedules.filter((s) => toJsDay(s.day_of_week) === h.day)) await http.delete(`/config/schedules/${s.id}/`)
      if (!h.closed) await http.post('/config/schedules/', { day_of_week: toBackendDay(h.day), opening_time: h.open, closing_time: h.close, is_active: true })
    }

    // --- Anticipación mínima en días (espacios, asesorías y capacitaciones)
    const days = Math.max(0, Math.round(next.minNoticeDays))
    if (days !== remote.minNoticeDays) {
      await upsertParameter(remote.parameters, MIN_NOTICE_CODE, String(days), 'Días mínimos de anticipación para solicitar una reserva de espacio, una asesoría o una capacitación.')
    }

    // --- URL del Repositorio Institucional (HU-11)
    const url = next.repositoryUrl.trim()
    if (url !== (remote.repositoryUrl ?? '')) {
      if (remote.repositoryUrl === null) {
        await http.post('/config/parameters/', { code: REPOSITORY_CODE, value: url, data_type: 'STRING', description: 'URL de depósito del Repositorio Institucional (autoarchivo).' })
      } else {
        await http.patch(`/config/parameters/${REPOSITORY_CODE}/`, { value: url })
      }
    }

    // --- Horas antes del servicio para cancelar o reprogramar lo ya aprobado (HU-28)
    if (next.minHoursToCancel !== remote.cancelHours) {
      await upsertParameter(remote.parameters, CANCEL_HOURS_CODE, String(next.minHoursToCancel), 'Horas antes del servicio hasta las que el usuario puede cancelar o reprogramar una reserva de espacio, una asesoría o una capacitación.')
    }

    // --- Límites de asesorías, tablets y QR de asistencia
    for (const k of LIMIT_KEYS) {
      const value = String(Math.max(1, Math.round(next.limits[k])))
      if (value !== String(Number(remote.parameters.get(LIMITS[k].code) ?? LIMITS[k].fallback))) {
        await upsertParameter(remote.parameters, LIMITS[k].code, value, LIMITS[k].description)
      }
    }

    // --- Correo institucional: remitente, respuesta y firma
    for (const k of EMAIL_KEYS) {
      const value = next.email[k].trim()
      const before = remote.parameters.get(EMAIL[k].code)
      // Un parámetro que no existe y se deja vacío no se crea.
      if (before === undefined && !value) continue
      await upsertParameter(remote.parameters, EMAIL[k].code, value, EMAIL[k].description, 'STRING')
    }

    return toSettings(await fetchRemote())
  },

  // --- Festivos sueltos (sincronización con Nager.Date): `GET` es público, `POST` exige `system_config.manage_parameters`.
  async listHolidays(from, to) {
    const rows = await http.all<BHoliday>('/config/holidays/', { from, to }, false)
    return rows.map<Holiday>((h) => ({ id: String(h.id), date: h.date, name: h.name }))
  },

  async addHoliday(holiday) {
    const h = await http.post<BHoliday>('/config/holidays/', { date: holiday.date, name: holiday.name.trim() })
    return { id: String(h.id), date: h.date, name: h.name }
  },

  // --- Plantillas de correo (HU-28): `/notifications/templates/`, permiso `system_config.manage_parameters`.
  async listTemplates() {
    return (await http.all<BTemplate>('/notifications/templates/')).map(toTemplate)
  },

  async listTemplatesPage(query) {
    const { items, count } = await http.page<BTemplate>('/notifications/templates/', query)
    return { items: items.map(toTemplate), count }
  },

  async saveTemplate(item) {
    const body: Record<string, unknown> = { name: item.name.trim(), event_type: item.event, request_type: item.service, subject: item.subject, body: item.body }
    if (item.active !== undefined) body.is_active = item.active
    const saved = item.id ? await http.patch<BTemplate>(`/notifications/templates/${item.id}/`, body) : await http.post<BTemplate>('/notifications/templates/', body)
    return toTemplate(saved)
  },

  async removeTemplate(id) {
    await http.delete(`/notifications/templates/${id}/`)
  },
}
