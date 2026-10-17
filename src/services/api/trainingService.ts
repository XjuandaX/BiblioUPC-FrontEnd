import type { ITrainingService } from '../contracts'
import type { Modality, TrainingRequest } from '@/types'
import { mockImplementation } from '../mock'
import { db, pushRequest } from '../mock/db'
import { ApiError, http } from './http'

interface BackendTrainingRequest {
  id: number
  status: string
  created_at: string
}

const MODALITY_TO_BACKEND: Record<Modality, string> = { Presencial: 'IN_PERSON', Virtual: 'VIRTUAL' }

/**
 * El backend todavía no tiene un endpoint para listar las líneas de formación, así que la lista
 * sigue siendo de ejemplo (l1, l2…). Mientras tanto se asume que en el admin de Django se crearon
 * las líneas en ese mismo orden, de modo que "l1" = id 1, "l2" = id 2, etc.
 * TODO: pedir al equipo de backend `GET /trainings/lines/` y reemplazar este mapeo.
 */
const backendLineId = (lineId: string) => {
  const n = Number(lineId.replace(/\D+/g, ''))
  if (!n) throw new ApiError('Línea de formación no válida.', 400)
  return n
}

export const trainingService: ITrainingService = {
  ...mockImplementation.training,

  /** HU-10: la solicitud se guarda en el backend (con sus validaciones de fecha hábil y anticipación). */
  async submitRequest(userId, payload) {
    const created = await http.post<BackendTrainingRequest>('/trainings/requests/', {
      modality: MODALITY_TO_BACKEND[payload.modality],
      training_line: backendLineId(payload.lineId),
      desired_date: payload.date,
      desired_time: payload.time,
      objective: payload.objective,
      group_or_subject: payload.group,
      estimated_participants: payload.participants,
    })

    const user = db.users.find((u) => u.id === userId)
    const line = db.trainingLines.find((l) => l.id === payload.lineId)
    const request: TrainingRequest = {
      id: `CP-${created.id}`,
      requesterId: userId,
      requesterName: user?.name ?? '',
      lineName: line?.name ?? '',
      status: 'Pendiente',
      ...payload,
    }
    // "Mis solicitudes" sigue usando datos de ejemplo: se agrega aquí para que se vea el trámite recién creado.
    pushRequest({
      id: request.id,
      userId,
      kind: 'capacitacion',
      title: `Capacitación: ${request.lineName}`,
      status: 'Pendiente',
      createdAt: created.created_at,
      updatedAt: created.created_at,
      scheduledFor: payload.date,
      detail: `${payload.modality} · ${payload.participants} participantes · ${payload.group}`,
    })
    return request
  },
}
