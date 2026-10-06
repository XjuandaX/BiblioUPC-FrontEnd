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
