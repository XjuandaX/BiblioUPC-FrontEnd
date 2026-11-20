/**
 * Nager.Date (https://date.nager.at): API pública de días festivos, sin clave y con CORS abierto.
 * Solo se envía el año y el país; ningún dato de la sesión ni del usuario.
 */
const NAGER_URL = 'https://date.nager.at/api/v3/PublicHolidays'
export const HOLIDAYS_COUNTRY = 'CO'

interface NagerHoliday {
  date: string
  localName: string
  name: string
  global: boolean
  types: string[]
}

export interface PublicHoliday {
  date: string
  /** Nombre en español (`localName`). */
  name: string
}

async function fetchYear(year: number, country: string): Promise<PublicHoliday[]> {
  let res: Response
  try {
    res = await fetch(`${NAGER_URL}/${year}/${country}`)
  } catch {
    throw new Error('No se pudo consultar el calendario de festivos (Nager.Date). Revisa la conexión e inténtalo de nuevo.')
  }
  // 204 = año sin datos para ese país.
  if (res.status === 204) return []
  if (!res.ok) throw new Error(`El calendario de festivos (Nager.Date) respondió con un error (${res.status}).`)
  const data = (await res.json()) as NagerHoliday[]
  // Solo los festivos nacionales: los regionales (`global: false`) no cierran la Biblioteca.
  return data.filter((h) => h.global).map((h) => ({ date: h.date, name: (h.localName || h.name).trim().slice(0, 150) }))
}

/** Festivos nacionales de los años indicados, en orden de fecha y sin fechas repetidas. */
export async function fetchPublicHolidays(years: number[], country = HOLIDAYS_COUNTRY): Promise<PublicHoliday[]> {
  const lists = await Promise.all([...new Set(years)].map((y) => fetchYear(y, country)))
  const byDate = new Map<string, PublicHoliday>()
  lists.flat().forEach((h) => byDate.has(h.date) || byDate.set(h.date, h))
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date))
}
