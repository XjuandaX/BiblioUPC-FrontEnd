import { loanStatusCode, requestStatusLabel } from '@/config/requestStatus'
import type { IRequestsService } from '../contracts'
import { clone, delay } from '@/utils/misc'
import { db, syncRequest } from './db'
import { advisoryService } from './advisoryService'
import { tabletsService } from './tabletsService'

export const requestsService: IRequestsService = {
  async listForUser(userId) {
    await delay()
    return clone(db.requests.filter((r) => r.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))).map((r) => {
      const loan = r.kind === 'tablet' && db.loans.find((l) => l.id === r.id)
      if (loan) return { ...r, statusLabel: requestStatusLabel(loanStatusCode[loan.status], loan.status, true) }
      const training = db.trainingRequests.find((x) => x.id === r.id)
      return { ...r, awaitingAnswer: training?.status === 'En revisión' && !!training.proposedDate }
    })
  },
  async listActivity() {
    await delay(150)
    return db.requests
      .filter((r) => r.status !== 'Pendiente')
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 10)
      .map((r) => ({ at: r.updatedAt, status: r.status, reason: r.reason, service: r.title }))
  },
  async getDetail(request) {
    await delay(150)
    const training = db.trainingRequests.find((x) => x.id === request.id)
    return {
      fields: request.detail ? [{ label: 'Detalle', value: request.detail }] : [],
      history: [
        { at: request.createdAt, status: 'Pendiente', reason: 'Solicitud creada.' },
        ...(request.status !== 'Pendiente' ? [{ at: request.updatedAt, status: request.status, reason: request.reason }] : []),
      ],
      proposal: training?.status === 'En revisión' && training.proposedDate ? { date: training.proposedDate, time: training.proposedTime ?? training.time } : undefined,
    }
  },
  async cancel(id, reason) {
    await delay()
    const r = db.requests.find((x) => x.id === id)
    if (!r) throw new Error('Solicitud no encontrada')
    // Asesorías y préstamos de tablets tienen sus propias reglas de cancelación.
    if (db.appointments.some((x) => x.id === id)) {
      await advisoryService.cancelMine(id, reason)
      return clone(db.requests.find((x) => x.id === id)!)
    }
    if (db.loans.some((x) => x.id === id)) {
      await tabletsService.cancelLoan(id)
      return clone(db.requests.find((x) => x.id === id)!)
    }
    if (!['Pendiente', 'En revisión', 'Aprobada'].includes(r.status)) throw new Error('Esta solicitud ya no se puede cancelar.')
    syncRequest(id, 'Cancelada', 'Cancelada por el usuario.')
    // Refleja la cancelación en la entidad de origen.
    const res = db.reservations.find((x) => x.id === id)
    if (res) res.status = 'Cancelada'
    const tr = db.trainingRequests.find((x) => x.id === id)
    if (tr) tr.status = 'Cancelada'
    const ap = db.appointments.find((x) => x.id === id)
    if (ap) ap.status = 'Cancelada'
    return clone(r)
  },
}
