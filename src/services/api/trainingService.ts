import { requestStatusLabel } from '@/config/requestStatus'
import { ConfirmationRequired, type ITrainingService, type TrainingDecision } from '../contracts'
import type { Modality, TrainingLine, TrainingRequest } from '@/types'
import { ApiError, http } from './http'
import { hhmm, MODALITY_FROM_BACKEND, numId, requestStatus, toHistory, type BackendHistoryEntry, requesterBody } from './shared'

interface BackendLine {
  id: number
  name: string
  description: string
  is_active?: boolean
}

interface BackendTrainingRequest {
  id: number
  status: string
  status_display: string
  training_line: { id: number; name: string }
  quality_rating?: number | null
  quality_comment?: string
  notes?: string
  modality: string
  desired_date: string
  desired_time: string
  objective?: string
  group_or_subject?: string
  estimated_participants: number
  proposed_date: string | null
  proposed_time: string | null
  created_at: string
}

/** Fila de la bandeja del personal y su detalle (HU-12). */
interface BackendManagedRequest extends BackendTrainingRequest {
  requester: { id: string; name: string; email: string }
  responsible: { id: string; name: string } | null
  proposal_accepted?: boolean | null
  held_at?: string | null
  actual_participants?: number | null
  result?: string
  history?: BackendHistoryEntry[]
}

const MODALITY_TO_BACKEND: Record<Modality, string> = { Presencial: 'IN_PERSON', Virtual: 'VIRTUAL' }

const toLine = (l: BackendLine): TrainingLine => ({ id: String(l.id), name: l.name, description: l.description, active: l.is_active ?? true })

const toRequest = (r: BackendTrainingRequest | BackendManagedRequest): TrainingRequest => {
  const managed = 'requester' in r ? r : null
  const history = managed?.history ? toHistory(managed.history) : undefined
  // El motivo de un rechazo o una cancelación queda en la última entrada del historial.
  const last = history?.at(-1)
  return {
    id: `CP-${r.id}`,
    requesterId: managed?.requester.id ?? '',
    requesterName: managed?.requester.name ?? '',
    requesterEmail: managed?.requester.email,
    lineId: String(r.training_line.id),
    lineName: r.training_line.name,
    modality: MODALITY_FROM_BACKEND[r.modality] ?? 'Presencial',
    date: r.desired_date,
    time: hhmm(r.desired_time),
    objective: r.objective ?? '',
    group: r.group_or_subject ?? '',
    participants: r.estimated_participants,
    status: requestStatus(r.status),
    statusLabel: requestStatusLabel(r.status, r.status_display),
    assignee: managed?.responsible?.name,
    assigneeId: managed?.responsible?.id,
    proposedDate: r.proposed_date ?? undefined,
    proposedTime: r.proposed_time ? hhmm(r.proposed_time) : undefined,
    decisionReason: last && ['REJECTED', 'CANCELLED'].includes(r.status) ? last.reason : undefined,
    result: managed?.result || undefined,
    actualParticipants: managed?.actual_participants ?? undefined,
    createdAt: r.created_at,
    history,
    qualityRating: r.quality_rating ?? null,
    qualityComment: r.quality_comment || undefined,
    notes: r.notes || undefined,
  }
}

const manage = (id: string) => `/trainings/requests/manage/${numId(id)}`

/** Acción del personal → ruta y cuerpo que espera el backend. */
function decisionRequest(d: TrainingDecision): [string, object] {
  switch (d.action) {
    case 'aprobar':
      return ['approve', {}]
    case 'rechazar':
      return ['reject', { reason: d.reason, reason_category: d.category }]
    case 'proponer-fecha':
      return ['propose-date', { proposed_date: d.date, proposed_time: d.time, reason: d.reason ?? '' }]
    case 'asignar':
      return ['assign', { responsible: d.assigneeId }]
    case 'realizada':
      return ['close', { result: d.result, actual_participants: d.participants }]
    case 'cancelar':
      return ['cancel', { reason: d.reason, reason_category: d.category }]
  }
}

export const trainingService: ITrainingService = {
  /** HU-09: las activas son públicas; la lista completa es de administración. */
  async listLines(onlyActive) {
    if (onlyActive) return (await http.get<BackendLine[]>('/trainings/lines/', { auth: false })).map(toLine)
    return (await http.all<BackendLine>('/trainings/lines/manage/')).map(toLine)
  },

  async saveLine(line) {
    const body = { name: line.name.trim(), description: line.description ?? '' }
    const saved = line.id ? await http.patch<BackendLine>(`/trainings/lines/manage/${numId(line.id)}/`, body) : await http.post<BackendLine>('/trainings/lines/manage/', body)
    return toLine(saved)
  },

  /** HU-09, CA3: si la línea tiene solicitudes activas el backend pide confirmación (409). */
  async setLineActive(id, active, confirm) {
    try {
      const saved = await http.request<BackendLine>(`/trainings/lines/manage/${numId(id)}/`, { method: 'PATCH', body: { is_active: active }, query: confirm ? { confirm: 'true' } : undefined })
      return toLine(saved)
    } catch (e) {
      const count = (e instanceof ApiError && e.status === 409 && (e.data as { active_requests?: number } | undefined)?.active_requests) || 0
      if (count) throw new ConfirmationRequired(`La línea tiene ${count} solicitud(es) activa(s) (pendientes, con fecha propuesta o aprobadas). Si la desactivas, no se podrán hacer nuevas solicitudes con ella; las existentes se conservan.`, count)
      throw e
    }
  },

  /** HU-10: el backend valida día hábil, anticipación mínima y horario de atención. */
  async submitRequest(_userId, payload) {
    const created = await http.post<BackendTrainingRequest>('/trainings/requests/', {
      modality: MODALITY_TO_BACKEND[payload.modality],
      training_line: numId(payload.lineId),
      desired_date: payload.date,
      desired_time: payload.time,
      objective: payload.objective,
      group_or_subject: payload.group,
      estimated_participants: payload.participants,
      notes: payload.notes?.trim() ?? '',
      ...requesterBody(payload.requester),
      // Obligatorio desde 2.1.0: sin él, 400.
      accept_terms: true,
    })
    return toRequest(created)
  },

  async listMine() {
    return (await http.all<BackendTrainingRequest>('/trainings/requests/')).map(toRequest)
  },

  async rate(id, data) {
    const comment = data.comment?.trim()
    return toRequest(await http.post<BackendTrainingRequest>(`/trainings/requests/${numId(id)}/rate/`, { quality_rating: data.rating, ...(comment ? { comment } : {}) }))
  },

  /** HU-12: bandeja del personal. */
  async listRequests() {
    return (await http.all<BackendManagedRequest>('/trainings/requests/manage/')).map(toRequest)
  },

  async getRequest(id) {
    return toRequest(await http.get<BackendManagedRequest>(`${manage(id)}/`))
  },

  async decide(id, decision) {
    const [action, body] = decisionRequest(decision)
    return toRequest(await http.post<BackendManagedRequest>(`${manage(id)}/${action}/`, body))
  },

  async answerProposal(id, accept) {
    await http.post(`/trainings/requests/${numId(id)}/${accept ? 'accept-date' : 'decline-date'}/`, {})
  },

  /** Responsables elegibles (personal con trainings.manage_requests), sin exponer el listado de usuarios. */
  async listResponsibles() {
    const people = await http.get<{ id: string; name: string }[]>('/trainings/requests/manage/responsibles/')
    return people.map((p) => ({ id: p.id, name: p.name, email: '', role: 'facilitador' as const, areas: ['capacitaciones' as const], program: '', active: true }))
  },
}
