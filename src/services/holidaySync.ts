import { addYears, parseISO, subYears } from 'date-fns'
import { services } from '@/services'
import { fetchPublicHolidays } from '@/services/external/nagerDate'
import { addDaysISO, toISODate, today } from '@/utils/dates'

/**
 * Sincroniza los festivos de Colombia (Nager.Date) con el backend (`/config/holidays/`).
 *
 * - Ventana: de hoy a un año. Se registran en el backend los festivos de la ventana que aún no tiene
 *   (se compara por fecha, así que no se tocan los que la administración cargó a mano, como los eventos
 *   institucionales, ni se borra nada).
 * - Se vuelve a sincronizar cuando cambia la ventana: al día siguiente de cada festivo (ya pasó y entra el
 *   del año siguiente) o cuando un festivo del año siguiente queda a menos de un año.
 * - Escribir festivos exige el permiso `system_config.manage_parameters`: la sincronización corre en el
 *   navegador del administrador (ver `HolidaySync`).
 */
const STATE_KEY = 'biblioteca.holidaySync'

export interface HolidaySyncState {
  /** Fecha y hora de la última sincronización (ISO). */
  checkedAt: string
  /** Último día que cubre la ventana sincronizada. */
  until: string
  /** Primer día en que hay que volver a sincronizar. */
  nextCheck: string
  /** Festivo que, al pasar, provoca la próxima sincronización. */
  nextHoliday: { date: string; name: string } | null
  /** Festivos de la ventana (en Nager.Date). */
  total: number
}

export interface HolidaySyncResult extends HolidaySyncState {
  /** Festivos registrados en el backend en esta sincronización. */
  added: { date: string; name: string }[]
  /** Festivos que el backend no aceptó (con su motivo). */
  failed: { date: string; name: string; reason: string }[]
}

export function readHolidaySyncState(): HolidaySyncState | null {
  try {
    const raw = localStorage.getItem(STATE_KEY)
    return raw ? (JSON.parse(raw) as HolidaySyncState) : null
  } catch {
    return null
  }
}

function writeState(state: HolidaySyncState) {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state))
  } catch {
    /* sin almacenamiento: se volverá a revisar en la próxima carga (no duplica nada) */
  }
}

/** ¿Toca sincronizar? Nunca se ha hecho en este navegador o ya llegó el día de la próxima revisión. */
export const isHolidaySyncDue = (state = readHolidaySyncState()) => !state || today() >= state.nextCheck

let running: Promise<HolidaySyncResult> | null = null

/** Sincroniza ahora. Si ya hay una sincronización en curso, devuelve esa misma. */
export function syncHolidays(): Promise<HolidaySyncResult> {
  running ??= run().finally(() => {
    running = null
  })
  return running
}

async function run(): Promise<HolidaySyncResult> {
  const from = today()
  const until = toISODate(addYears(parseISO(from), 1))
  const year = Number(from.slice(0, 4))
  // El año siguiente al de `until` sirve para saber cuándo entra un festivo nuevo en la ventana.
  const calendar = await fetchPublicHolidays([year, year + 1, year + 2])
  const inWindow = calendar.filter((h) => h.date >= from && h.date <= until)

  const registered = new Set((await services.settings.listHolidays(from, until)).map((h) => h.date))
  const added: HolidaySyncResult['added'] = []
  const failed: HolidaySyncResult['failed'] = []
  for (const h of inWindow.filter((x) => !registered.has(x.date))) {
    try {
      await services.settings.addHoliday(h)
      added.push(h)
    } catch (e) {
      failed.push({ ...h, reason: e instanceof Error ? e.message : 'Error desconocido.' })
    }
  }

  // Próxima revisión: el día después del primer festivo de la ventana, o el día en que el primer festivo
  // fuera de la ventana queda a un año, lo que ocurra antes. Si algo falló, se reintenta mañana.
  const nextHoliday = inWindow[0] ?? null
  const beyond = calendar.find((h) => h.date > until)
  const candidates = [nextHoliday && addDaysISO(nextHoliday.date, 1), beyond && toISODate(subYears(parseISO(beyond.date), 1))].filter((d): d is string => !!d && d > from)
  const tomorrow = addDaysISO(from, 1)
  const nextCheck = failed.length ? tomorrow : (candidates.sort()[0] ?? addDaysISO(from, 30))

  const state: HolidaySyncState = { checkedAt: new Date().toISOString(), until, nextCheck, nextHoliday, total: inWindow.length }
  writeState(state)
  return { ...state, added, failed }
}
