import { requestStatusLabel } from '@/config/requestStatus'
import type { IRequestsService } from '../contracts'
import type { ServiceKind, ServiceRequest } from '@/types'
import { fmtShort } from '@/utils/dates'
import { advisoryService } from './advisoryService'
import { spacesService } from './spacesService'
import { tabletsService } from './tabletsService'
import { ApiError, http } from './http'
import { hhmm, numId, requestStatus, toHistory, type BackendHistoryEntry } from './shared'

interface BackendSummary {
  id: number
  service: string
  service_label: string
  title: string
  status: string
  status_label: string
  created_at: string
  scheduled_for: string | null
}
interface BackendDetail extends BackendSummary {
  details: Record<string, string | number | null>
  closed_at: string | null
  history: BackendHistoryEntry[]
}
/** Asesorías y préstamos tienen su propio número (el que ve el usuario en esos módulos). */
interface BackendModuleRef {
  id: number
  request_id: number
}

const KIND: Record<string, ServiceKind> = { TRAINING: 'capacitacion', ADVISORY: 'asesoria', SPACE_RESERVATION: 'espacio', TABLET_LOAN: 'tablet' }
const PREFIX: Record<ServiceKind, string> = { capacitacion: 'CP', asesoria: 'AS', espacio: 'ES', tablet: 'TB', deposito: 'DP' }
const OPEN = ['PENDING', 'RESCHEDULE_PROPOSED', 'APPROVED']
/** Los préstamos de tablet solo se cancelan mientras están reservados (aún no entregados). */
const cancellable = (kind: ServiceKind, status: string) => (kind === 'tablet' ? ['PENDING', 'APPROVED'] : OPEN).includes(status)

const FIELD_LABELS: Record<string, string> = {
  training_line: 'Línea de formación',
  topic: 'Tema',
  facilitator: 'Facilitador',
  space: 'Espacio',
  tablet: 'Tablet',
  modality: 'Modalidad',
  desired_date: 'Fecha deseada',
  desired_time: 'Hora deseada',
  proposed_date: 'Fecha propuesta',
  proposed_time: 'Hora propuesta',
  date: 'Fecha',
  start_time: 'Hora de inicio',
  end_time: 'Hora de fin',
  due_date: 'Fecha de devolución',
  due_time: 'Hora de devolución',
  group_or_subject: 'Grupo o asignatura',
  estimated_participants: 'Participantes',
  estimated_attendees: 'Asistentes',
  purpose: 'Propósito',
  objective: 'Objetivo',
  need_description: 'Necesidad',
  virtual_link: 'Enlace de la sesión virtual',
  group_size: 'Personas',
  hours: 'Horas',
}

const display = (value: string | number) => {
  if (typeof value === 'number') return String(value)
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return fmtShort(value)
  if (/^\d{2}:\d{2}(:\d{2})?$/.test(value)) return hhmm(value)
  return value
}

/**
 * "Mis solicitudes" (HU-08): una sola lista del backend con todos los servicios (`/me/requests/`).
 * Los radicados de asesorías y tablets usan el número propio de esos módulos para que coincidan con lo que ve el usuario allí.
 */
export const requestsService: IRequestsService = {
  async listForUser(userId) {
    const [list, appointments, loans] = await Promise.all([
      http.all<BackendSummary>('/me/requests/'),
      http.all<BackendModuleRef>('/advisories/appointments/'),
      http.all<BackendModuleRef>('/tablets/loans/'),
    ])
    const moduleId = new Map<number, number>([...appointments, ...loans].map((x) => [x.request_id, x.id]))

    return list.map((r): ServiceRequest => {
      const kind = KIND[r.service] ?? 'capacitacion'
      const own = kind === 'asesoria' || kind === 'tablet' ? (moduleId.get(r.id) ?? r.id) : r.id
      return {
        id: `${PREFIX[kind]}-${own}`,
        requestId: r.id,
        userId,
        kind,
        title: r.title,
        status: requestStatus(r.status),
        statusLabel: requestStatusLabel(r.status, r.status_label, kind === 'tablet'),
        createdAt: r.created_at,
        updatedAt: r.created_at,
        scheduledFor: r.scheduled_for?.slice(0, 10),
        detail: r.scheduled_for ? `${fmtShort(r.scheduled_for.slice(0, 10))} · ${r.scheduled_for.slice(11, 16)}` : undefined,
        cancellable: cancellable(kind, r.status),
        awaitingAnswer: kind === 'capacitacion' && r.status === 'RESCHEDULE_PROPOSED',
      }
    })
  },

  async getDetail(request) {
    if (!request.requestId) throw new ApiError('Solicitud no encontrada.', 404)
    const d = await http.get<BackendDetail>(`/me/requests/${request.requestId}/`)
    const fields = Object.entries(d.details)
      .filter(([key, value]) => value !== null && value !== '' && FIELD_LABELS[key])
      .map(([key, value]) => ({ label: FIELD_LABELS[key], value: display(value as string | number) }))
    const proposedDate = d.details.proposed_date
    return {
      fields,
      history: toHistory(d.history, request.kind === 'tablet'),
      closedAt: d.closed_at ?? undefined,
      proposal: d.status === 'RESCHEDULE_PROPOSED' && typeof proposedDate === 'string' ? { date: proposedDate, time: hhmm(String(d.details.proposed_time ?? '')) } : undefined,
    }
  },

  async listActivity() {
    const page = await http.get<{ results: (BackendHistoryEntry & { request_id: number; service_label: string })[] }>('/me/activity/')
    return page.results.map((a) => ({ ...toHistory([a])[0], service: a.service_label, requestId: a.request_id }))
  },

  async cancel(id, reason) {
    if (id.startsWith('CP-')) {
      await http.post(`/trainings/requests/${numId(id)}/cancel/`, { reason: reason ?? '' })
    } else if (id.startsWith('AS-')) {
      await advisoryService.cancelMine(id, reason)
    } else if (id.startsWith('ES-')) {
      await spacesService.cancelOwn(id, reason)
    } else if (id.startsWith('TB-')) {
      await tabletsService.cancelLoan(id, reason)
    } else {
      throw new ApiError('Esta solicitud no se puede cancelar desde el portal. Comunícate con la Biblioteca.', 501)
    }
    const fresh = (await this.listForUser('')).find((r) => r.id === id)
    if (!fresh) throw new ApiError('Solicitud no encontrada.', 404)
    return fresh
  },
}
