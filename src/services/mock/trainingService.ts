import type { ITrainingService } from '../contracts'
import { clone, delay, nextId } from '@/utils/misc'
import { db, pushRequest, syncRequest } from './db'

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
  async setLineActive(id, active) {
    await delay(200)
    const l = db.trainingLines.find((x) => x.id === id)
    if (!l) throw new Error('Línea no encontrada')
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
        syncRequest(id, 'En revisión', `Nueva fecha propuesta: ${decision.date}`)
        break
      case 'asignar':
        r.assignee = decision.assignee
        break
      case 'realizada':
        r.status = 'Completada'
        r.result = decision.result
        syncRequest(id, 'Completada')
        break
    }
    return clone(r)
  },
}
