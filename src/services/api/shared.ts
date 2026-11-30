import { requestStatusLabel } from '@/config/requestStatus'
import type { Modality, RequestHistoryEntry, RequesterData, RequestStatus } from '@/types'

/**
 * «Tus datos» de una solicitud en el formato del backend (2.1.0). Solo se envía lo que tiene valor: lo vacío lo toma
 * el backend del perfil.
 */
export const requesterBody = (d?: RequesterData): Record<string, string> => {
  if (!d) return {}
  const body: Record<string, string> = {
    contact_phone: (d.contactPhone ?? '').replace(/\D/g, '').replace(/^57(?=3\d{9}$)/, ''),
    campus: d.campus ?? '',
    education_level: d.educationLevel ?? '',
    faculty: d.faculty ?? '',
    program: d.program ?? '',
    semester: d.semester ?? '',
  }
  return Object.fromEntries(Object.entries(body).filter(([, v]) => v))
}

/** "08:00:00" → "08:00". */
export const hhmm = (time: string | null | undefined) => (time ? time.slice(0, 5) : '')

/** "AS-12" → 12. Los radicados del portal llevan un prefijo; el backend trabaja con el número. */
export const numId = (id: string) => {
  const n = Number(id.replace(/\D+/g, ''))
  return n
}

/** Estados de solicitud del backend → estados del portal. */
export const REQUEST_STATUS: Record<string, RequestStatus> = {
  PENDING: 'Pendiente',
  APPROVED: 'Aprobada',
  REJECTED: 'Rechazada',
  CANCELLED: 'Cancelada',
  RESCHEDULE_PROPOSED: 'En revisión',
  IN_PROGRESS: 'Aprobada',
  OVERDUE: 'Aprobada',
  COMPLETED: 'Completada',
}
export const requestStatus = (status: string): RequestStatus => REQUEST_STATUS[status] ?? 'Pendiente'

export const MODALITY_FROM_BACKEND: Record<string, Modality> = { IN_PERSON: 'Presencial', VIRTUAL: 'Virtual', HYBRID: 'Presencial' }

/** Los días del backend van de 0=lunes a 6=domingo; en el portal, 0=domingo … 6=sábado. */
export const dowToBackend = (dow: number) => (dow + 6) % 7
export const dowFromBackend = (dow: number) => (dow + 1) % 7

/** El backend devuelve rutas de archivos relativas (/media/…): se completan con su dirección. */
export const absoluteUrl = (url: string | null | undefined, apiUrl: string) => {
  if (!url) return ''
  if (/^https?:|^data:/.test(url)) return url
  try {
    return new URL(url, new URL(apiUrl).origin).toString()
  } catch {
    return url
  }
}

const splitList = (text: string | null | undefined) =>
  (text ?? '')
    .split(/[,\n;]+/)
    .map((x) => x.trim())
    .filter(Boolean)
export const toList = splitList
export const fromList = (items: string[]) => items.join(', ')

/** Entrada del historial de estados de una solicitud (ServiceRequestHistory del backend). */
export interface BackendHistoryEntry {
  previous_status: string
  new_status: string
  new_status_display: string
  reason: string
  changed_by: string | null
  /** Solo en el detalle de reservas del personal (HU-19). */
  changed_by_name?: string | null
  created_at: string
}
export const toHistory = (entries: BackendHistoryEntry[] = [], isTablet = false): RequestHistoryEntry[] =>
  entries.map((h) => ({ at: h.created_at, status: requestStatusLabel(h.new_status, h.new_status_display, isTablet), by: h.changed_by ?? undefined, reason: h.reason || undefined }))
