import { ConfirmationRequired, type ITrainingService } from '../contracts'
import { clone, delay, nextId } from '@/utils/misc'
import { db, pushRequest, sessionUserId, syncRequest } from './db'

export const trainingService: ITrainingService = {
  async listLines(onlyActive) {
    await delay(200)
    return clone(db.trainingLines.filter((l) => !onlyActive || l.active))
  },
  async saveLine(line) {
    await delay()
    if (line.id) {
      const existing = db.trainingLines.find((l) => l.id === line.id)
      if (!existing) throw new Error('Línea no encontrada')
      Object.assign(existing, line)
      return clone(existing)
    }
    const created = { id: nextId('l'), description: '', active: true, durationHours: 2, modality: 'Presencial' as const, ...line }
    db.trainingLines.push(created)
    return clone(created)
  },
  async setLineActive(id, active, confirm) {
    await delay(200)
    const l = db.trainingLines.find((x) => x.id === id)
    if (!l) throw new Error('Línea no encontrada')
    const inUse = db.trainingRequests.filter((r) => r.lineId === id && ['Pendiente', 'En revisión', 'Aprobada'].includes(r.status)).length
    if (!active && inUse && !confirm) throw new ConfirmationRequired(`La línea tiene ${inUse} solicitud(es) activa(s). Si la desactivas, no se podrán hacer nuevas solicitudes con ella; las existentes se conservan.`, inUse)
    l.active = active
    return clone(l)
  },
  async submitRequest(userId, payload) {
    await delay(700)
    const user = db.users.find((u) => u.id === userId)
    const line = db.trainingLines.find((l) => l.id === payload.lineId)
    if (!user || !line) throw new Error('Datos de solicitud inválidos')
    const now = new Date().toISOString()
    const req = { id: nextId('CP'), requesterId: userId, requesterName: user.name, lineName: line.name, status: 'Pendiente' as const, ...payload }
    db.trainingRequests.unshift(req)
    pushRequest({
      id: req.id,
      userId,
      kind: 'capacitacion',
      title: `Capacitación: ${line.name}`,
      status: 'Pendiente',
      createdAt: now,
      updatedAt: now,
      scheduledFor: payload.date,
      detail: `${payload.modality} · ${payload.participants} participantes · ${payload.group}`,
    })
    return clone(req)
  },
  async listRequests() {
    await delay()
    return clone(db.trainingRequests)
  },
  async listResponsibles() {
    await delay(150)
    return clone(db.users.filter((u) => u.active && (u.role === 'administrador' || (u.role === 'facilitador' && u.areas.includes('capacitaciones')))))
  },
  async getRequest(id) {
    await delay(200)
    const r = db.trainingRequests.find((x) => x.id === id)
    if (!r) throw new Error('Solicitud no encontrada')
    return clone(r)
  },
  async answerProposal(id, accept) {
    await delay(300)
    const r = db.trainingRequests.find((x) => x.id === id)
    if (!r) throw new Error('Solicitud no encontrada')
    if (accept && r.proposedDate) r.date = r.proposedDate
    r.status = accept ? 'Aprobada' : 'Pendiente'
    r.proposedDate = undefined
    syncRequest(id, r.status)
  },
  async decide(id, decision) {
    await delay(400)
    const r = db.trainingRequests.find((x) => x.id === id)
    if (!r) throw new Error('Solicitud no encontrada')
    switch (decision.action) {
      case 'aprobar':
        r.status = 'Aprobada'
        syncRequest(id, 'Aprobada')
        break
      case 'rechazar':
        r.status = 'Rechazada'
        r.decisionReason = decision.reason
        syncRequest(id, 'Rechazada', decision.reason)
        break
      case 'proponer-fecha':
        r.status = 'En revisión'
        r.proposedDate = decision.date
        r.proposedTime = decision.time
        syncRequest(id, 'En revisión', `Nueva fecha propuesta: ${decision.date}`)
        break
      case 'asignar':
        r.assigneeId = decision.assigneeId
        r.assignee = db.users.find((u) => u.id === decision.assigneeId)?.name ?? decision.assigneeId
        break
      case 'cancelar':
        r.status = 'Cancelada'
        r.decisionReason = decision.reason
        syncRequest(id, 'Cancelada', decision.reason)
        break
      case 'realizada':
        r.status = 'Completada'
        r.result = decision.result
        r.actualParticipants = decision.participants
        syncRequest(id, 'Completada')
        break
    }
    return clone(r)
  },
  async listMine() {
    await delay(150)
    const me = sessionUserId()
    return clone(db.trainingRequests.filter((r) => r.requesterId === me))
  },
  async rate(id, data) {
    await delay()
    const r = db.trainingRequests.find((x) => x.id === id)
    if (!r) throw new Error('Solicitud no encontrada')
    if (r.status !== 'Completada') throw new Error('Solo se califica una capacitación finalizada.')
    if (r.qualityRating) throw new Error('Esta capacitación ya fue calificada.')
    r.qualityRating = data.rating
    r.qualityComment = data.comment?.trim() || undefined
    return clone(r)
  },
}
