import { API_URL } from '@/config/env'

const TOKENS_KEY = 'biblioteca.tokens'

interface Tokens {
  access: string
  refresh: string
}

const read = (): Tokens | null => {
  try {
    const raw = localStorage.getItem(TOKENS_KEY)
    return raw ? (JSON.parse(raw) as Tokens) : null
  } catch {
    return null
  }
}
export const tokenStore = {
  get: read,
  set(tokens: Tokens) {
    try {
      localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens))
    } catch {
      /* almacenamiento no disponible: la sesión dura hasta recargar */
    }
  },
  clear() {
    try {
      localStorage.removeItem(TOKENS_KEY)
    } catch {
      /* nada */
    }
  },
}

/** Error de la API con un mensaje listo para mostrar al usuario. */
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public data?: unknown,
  ) {
    super(message)
  }
}

/** Nombres amigables de los campos que devuelve el backend en sus errores de validación. */
const FIELD_LABELS: Record<string, string> = {
  desired_date: 'Fecha deseada',
  desired_time: 'Hora deseada',
  scheduled_date: 'Fecha asignada',
  group_size: 'Número de personas',
  members: 'Integrantes',
  education_level: 'Nivel de formación',
  faculty: 'Facultad',
  semester: 'Semestre',
  subject: 'Asignatura o proyecto',
  contact_phone: 'Teléfono de contacto',
  virtual_link: 'Enlace de la sesión virtual',
  quality_rating: 'Calificación',
  attended: 'Asistencia',
  topic: 'Tema',
  email: 'Correo',
  password: 'Contraseña',
  institutional_id: 'Identificación',
  first_name: 'Nombres',
  last_name: 'Apellidos',
  user_type: 'Tipo de usuario',
  department: 'Facultad o dependencia',
  accept_privacy: 'Política de datos',
  token: 'Código QR',
  tablet: 'Tablet',
  hours: 'Duración',
  training_line: 'Línea de formación',
  modality: 'Modalidad',
  objective: 'Objetivo',
  group_or_subject: 'Grupo o asignatura',
  estimated_participants: 'Participantes',
  title: 'Título',
  slug: 'Identificador (slug)',
  body: 'Contenido',
  content_type: 'Tipo de contenido',
  status: 'Estado',
  name: 'Nombre',
  start_date: 'Fecha de inicio',
  end_date: 'Fecha de fin',
  date: 'Fecha',
  opening_time: 'Hora de apertura',
  closing_time: 'Hora de cierre',
  phone: 'Teléfono',
  program: 'Programa',
  role: 'Rol',
  value: 'Valor',
  slot: 'Franja',
  need_description: 'Descripción de la necesidad',
  start_time: 'Hora de inicio',
  end_time: 'Hora de fin',
  purpose: 'Propósito',
  estimated_attendees: 'Asistentes',
  reason: 'Motivo',
  capacity: 'Capacidad',
  accept_terms: 'Condiciones de uso',
  device_condition: 'Estado del equipo',
  damage_description: 'Descripción del daño',
  internal_code: 'Código interno',
  serial: 'Serial',
  model: 'Modelo',
  days: 'Días',
  facilitator: 'Facilitador',
  slot_duration: 'Duración de la franja',
  is_active: 'Activo',
  description: 'Descripción',
  proposed_date: 'Fecha propuesta',
  proposed_time: 'Hora propuesta',
  responsible: 'Responsable',
  result: 'Resultado',
  actual_participants: 'Participantes reales',
  from: 'Desde',
  to: 'Hasta',
  published_at: 'Fecha de publicación',
}

/** Convierte el cuerpo de un error DRF en un texto legible. */
export function errorMessage(data: unknown, fallback: string): string {
  if (!data) return fallback
  if (typeof data === 'string') return data
  if (Array.isArray(data)) return data.map(String).join(' ')
  if (typeof data === 'object') {
    const obj = data as Record<string, unknown>
    if (typeof obj.detail === 'string') return obj.detail
    if (Array.isArray(obj.detail) && obj.detail.length) return obj.detail.map(String).join(' ')
    if (typeof obj.message === 'string') return obj.message
    const parts = Object.entries(obj).map(([field, v]) => {
      const text = Array.isArray(v) ? v.map(String).join(' ') : typeof v === 'string' ? v : ''
      if (!text) return ''
      return field === 'non_field_errors' ? text : `${FIELD_LABELS[field] ?? field}: ${text}`
    })
    const joined = parts.filter(Boolean).join(' · ')
    if (joined) return joined
  }
  return fallback
}

let refreshing: Promise<boolean> | null = null

async function refreshAccess(): Promise<boolean> {
  const tokens = tokenStore.get()
  if (!tokens?.refresh) return false
  refreshing ??= fetch(`${API_URL}/token/refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh: tokens.refresh }),
  })
    .then(async (res) => {
      if (!res.ok) return false
      const data = (await res.json()) as Partial<Tokens>
      if (!data.access) return false
      tokenStore.set({ access: data.access, refresh: data.refresh ?? tokens.refresh })
      return true
    })
    .catch(() => false)
    .finally(() => {
      refreshing = null
    })
  return refreshing
}

interface Options {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
  body?: unknown
  query?: Record<string, string | number | undefined>
  /** false = endpoint público (no envía el token). */
  auth?: boolean
}

async function send(url: string, opts: Options, retry = true): Promise<Response> {
  const headers: Record<string, string> = {}
  const isForm = typeof FormData !== 'undefined' && opts.body instanceof FormData
  if (opts.body !== undefined && !isForm) headers['Content-Type'] = 'application/json'
  const tokens = tokenStore.get()
  if (opts.auth !== false && tokens?.access) headers.Authorization = `Bearer ${tokens.access}`

  let res: Response
  try {
    res = await fetch(url, { method: opts.method ?? 'GET', headers, body: opts.body === undefined ? undefined : isForm ? (opts.body as FormData) : JSON.stringify(opts.body) })
  } catch {
    throw new ApiError('Hubo un error al conectar con el sistema, por favor intente de nuevo más tarde.', 0)
  }

  if (res.status === 401 && retry && opts.auth !== false && tokens?.refresh) {
    if (await refreshAccess()) return send(url, opts, false)
    tokenStore.clear()
    window.dispatchEvent(new Event('auth:expired'))
  }
  return res
}

async function parse<T>(res: Response): Promise<T> {
  if (res.status === 204) return undefined as T
  const text = await res.text()
  let data: unknown
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      if (res.ok) throw new ApiError('El servidor devolvió una respuesta inesperada.', res.status)
    }
  }
  if (res.status === 429) throw new ApiError('Demasiados intentos. Espera un minuto e inténtalo de nuevo.', 429, data)
  if (!res.ok) {
    const fallback =
      res.status === 401 ? 'Tu sesión no es válida. Inicia sesión de nuevo.' : res.status === 403 ? 'No tienes permiso para realizar esta acción.' : res.status === 404 ? 'No se encontró lo solicitado.' : 'Ocurrió un error en el servidor.'
    throw new ApiError(errorMessage(data, fallback), res.status, data)
  }
  return data as T
}

const buildUrl = (path: string, query?: Options['query']) => {
  const url = path.startsWith('http') ? new URL(path) : new URL(`${API_URL}${path}`)
  Object.entries(query ?? {}).forEach(([k, v]) => v !== undefined && url.searchParams.set(k, String(v)))
  return url.toString()
}

export const http = {
  request: <T>(path: string, opts: Options = {}) => send(buildUrl(path, opts.query), opts).then((r) => parse<T>(r)),
  get: <T>(path: string, opts: Omit<Options, 'method' | 'body'> = {}) => http.request<T>(path, { ...opts, method: 'GET' }),
  post: <T>(path: string, body?: unknown, opts: Omit<Options, 'method' | 'body'> = {}) => http.request<T>(path, { ...opts, method: 'POST', body: body ?? {} }),
  /** POST que también devuelve el código de estado (p. ej. 201 creado frente a 200 ya existía). */
  postWithStatus: async <T>(path: string, body?: unknown): Promise<{ data: T; status: number }> => {
    const res = await send(buildUrl(path), { method: 'POST', body: body ?? {} })
    return { data: await parse<T>(res), status: res.status }
  },
  patch: <T>(path: string, body: unknown) => http.request<T>(path, { method: 'PATCH', body }),
  put: <T>(path: string, body: unknown) => http.request<T>(path, { method: 'PUT', body }),
  delete: (path: string) => http.request<void>(path, { method: 'DELETE' }),

  /** Descarga un archivo (exportaciones). El nombre sale de Content-Disposition o, si no llega, de `fallbackName`. */
  async download(path: string, query: Options['query'], fallbackName?: string): Promise<{ blob: Blob; filename: string }> {
    const res = await send(buildUrl(path, query), {})
    if (!res.ok) await parse(res)
    const disposition = res.headers.get('Content-Disposition') ?? ''
    const filename = /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? fallbackName
    if (!filename) throw new ApiError('El servidor no indicó el nombre del archivo de exportación.', res.status)
    return { blob: await res.blob(), filename }
  },

  /** Una sola página de un listado de DRF: las tablas de 10 paginan y buscan en el servidor. */
  async page<T>(path: string, q: { page: number; pageSize: number; search?: string }, filters?: Options['query']): Promise<{ items: T[]; count: number }> {
    const res = await http.get<{ count: number; results: T[] }>(path, { query: { ...filters, page: q.page, page_size: q.pageSize, search: q.search || undefined } })
    return { items: res.results, count: res.count }
  },

  /** Recorre todas las páginas de un listado paginado de DRF ({count, next, results}). */
  async all<T>(path: string, query?: Options['query'], auth = true): Promise<T[]> {
    const out: T[] = []
    let next: string | null = buildUrl(path, query)
    while (next) {
      const page: { results?: T[]; next?: string | null } | T[] = await send(next, { auth }).then((r) => parse(r))
      if (Array.isArray(page)) return page
      out.push(...(page.results ?? []))
      next = page.next ?? null
    }
    return out
  },
}
