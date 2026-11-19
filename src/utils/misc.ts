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

/** Los espacios los reservan docentes y administrativos; un estudiante recibe 403 (USER_TYPE_NOT_ALLOWED). */
export const canReserveSpaces = (user: { userType?: string } | null | undefined) => !!user && user.userType !== 'Estudiante'
