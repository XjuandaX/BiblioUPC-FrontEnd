import type { IAttendanceService } from '../contracts'
import type { AttendanceRecord } from '@/types'
import { clone, delay } from '@/utils/misc'
import { db, sessionUserId } from './db'

/** Asistencia de demostración: el token es `demo-<requestId>` y los registros viven en memoria. */
const records: AttendanceRecord[] = []

function recordPerson(requestId: number, userId: string | null | undefined) {
  const user = db.users.find((u) => u.id === userId)
  if (!user) throw new Error('Inicia sesión para registrar tu asistencia.')
  const existing = records.find((r) => r.requestId === requestId && r.fullName === user.name.toUpperCase())
  if (existing) return { record: clone(existing), created: false }
  const record: AttendanceRecord = { requestId, fullName: user.name.toUpperCase(), program: user.program, semester: user.semester ?? '', createdAt: new Date().toISOString() }
  records.push(record)
  return { record: clone(record), created: true }
}

export const attendanceService: IAttendanceService = {
  async registerPerson(requestId, userId) { recordPerson(requestId, userId) },
  async getQr(requestId) {
    await delay(200)
    const now = new Date()
    return { requestId, token: `demo-${requestId}`, validFrom: now.toISOString(), validUntil: new Date(now.getTime() + 4 * 3_600_000).toISOString() }
  },
  async list(requestId) {
    await delay(200)
    return clone(records.filter((r) => r.requestId === requestId))
  },
  async scan(token) {
    await delay(400)
    const match = /^demo-(\d+)$/.exec(token.trim())
    if (!match) throw new Error('Código QR: el código QR no es válido.')
    const requestId = Number(match[1])
    return recordPerson(requestId, sessionUserId())
  },
}
