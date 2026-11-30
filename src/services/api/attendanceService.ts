import type { IAttendanceService } from '../contracts'
import type { AttendanceRecord } from '@/types'
import { http } from './http'

interface BackendRecord {
  request_id: number
  full_name: string
  program: string
  semester: string
  created_at: string
}

const toRecord = (r: BackendRecord): AttendanceRecord => ({ requestId: r.request_id, fullName: r.full_name, program: r.program, semester: r.semester, createdAt: r.created_at })

/**
 * Asistencia con QR (asesorías y capacitaciones aprobadas). El backend firma un token que sirve desde la hora de inicio
 * hasta `attendance-qr-hours` después; el portal lo dibuja como QR con la URL `/asistencia?token=…`.
 */
export const attendanceService: IAttendanceService = {
  async registerPerson(requestId, userId) {
    await http.post(`/attendance/${requestId}/manual/`, { user: userId })
  },
  async getQr(requestId) {
    const r = await http.get<{ request_id: number; token: string; valid_from: string; valid_until: string }>(`/attendance/${requestId}/qr/`)
    return { requestId: r.request_id, token: r.token, validFrom: r.valid_from, validUntil: r.valid_until }
  },

  async list(requestId) {
    return (await http.get<BackendRecord[]>(`/attendance/${requestId}/`)).map(toRecord)
  },

  async scan(token) {
    // 201 la primera vez y 200 si ya estaba registrado.
    const { data, status } = await http.postWithStatus<BackendRecord>('/attendance/', { token: token.trim() })
    return { record: toRecord(data), created: status === 201 }
  },
}
