export const delay = (ms = 300) => new Promise<void>((r) => setTimeout(r, ms))
export const clone = <T,>(v: T): T => structuredClone(v)

let seq = 1000
export const nextId = (prefix: string) => `${prefix}-${new Date().getFullYear()}-${String(++seq).padStart(4, '0')}`

export const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ')

export const initials = (name: string) =>
  name
    .replace(/^(Dr\.|Dra\.|Ing\.|Lic\.|Mg\.)\s*/i, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()

/** `error_code` que el backend adjunta a algunos errores (p. ej. TOO_SOON o SCHEDULE_CONFLICT al reservar un espacio). */
export const errorCodeOf = (e: unknown): string | undefined => {
  const data = (e as { data?: unknown } | null)?.data
  return data && typeof data === 'object' && 'error_code' in data ? String((data as { error_code: unknown }).error_code) : (e as { code?: string } | null)?.code
}

/**
 * Los espacios los reservan docentes y administrativos. El backend lo decide por el tipo de usuario
 * (`RESERVING_USER_TYPES = TEACHER, ADMINISTRATIVE`), no por el rol: en el portal el rol `estudiante` agrupa a toda
 * la comunidad, docentes incluidos. Cualquier otro tipo (estudiante, o una cuenta sin tipo) recibiría 403
 * (USER_TYPE_NOT_ALLOWED), así que se evalúa una lista de permitidos en vez de excluir solo a «Estudiante».
 */
const RESERVING_USER_TYPES = ['Docente', 'Administrativo']
export const canReserveSpaces = (user: { userType?: string } | null | undefined) => !!user && RESERVING_USER_TYPES.includes(user.userType ?? '')
