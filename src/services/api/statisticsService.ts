import type { IStatisticsService } from '../contracts'
import type { StatsFilters, StatsPoint } from '@/types'
import { http } from './http'

interface Series {
  labels: string[]
  values: number[]
}
interface BackendSummary {
  from: string
  to: string
  total: number
  by_service: Series
  by_month: Series
  /** Misma forma que `by_month`, con etiquetas AAAA-1 (enero a junio) y AAAA-2 (julio a diciembre). */
  by_semester?: Series
  by_user_type: Series
  by_program: Series
  by_status: Series
  by_modality: Series
  message: string | null
  unique_users?: number
  // Desgloses opcionales según la versión del backend.
  by_department?: Series
  by_service_month?: Record<string, Series>
  by_service_department?: Record<string, Series>
  // 2.1.0
  by_campus?: Series
  by_topic?: Series
  by_weekday?: Series
  response_hours?: Series
  tablet_loans?: { returned: number; average_hours: number | null; standard_hours: number; up_to_standard: number; under_one_hour: number }
  average_rating?: number | null
  rated?: number
  attendees?: number
  attendees_by_service?: Series
}

const SERVICE: Record<string, string> = { capacitacion: 'TRAINING', asesoria: 'ADVISORY', espacio: 'SPACE_RESERVATION', tablet: 'TABLET_LOAN' }
const USER_TYPE: Record<string, string> = { Estudiante: 'STUDENT', Docente: 'TEACHER', Administrativo: 'ADMINISTRATIVE' }
const MODALITY: Record<string, string> = { Presencial: 'IN_PERSON', Virtual: 'VIRTUAL', Híbrida: 'HYBRID' }

/** Filtros del portal → parámetros de `/statistics/summary/` y `/statistics/export/`. */
const toQuery = (f: StatsFilters) => ({
  from: f.from,
  to: f.to,
  service: f.service === 'todos' ? undefined : SERVICE[f.service],
  user_type: f.userType === 'todos' ? undefined : USER_TYPE[f.userType],
  modality: f.modality === 'todas' ? undefined : MODALITY[f.modality],
  status: f.status === 'todos' ? undefined : f.status,
  program: f.program || undefined,
  department: f.faculty || undefined,
  campus: f.campus || undefined,
})

const points = (s: Series): StatsPoint[] => s.labels.map((label, i) => ({ label, value: s.values[i] ?? 0 }))
const pointsBy = (m?: Record<string, Series>) => (m ? Object.fromEntries(Object.entries(m).map(([k, s]) => [k, points(s)])) : undefined)

/** HU-26: indicadores y exportación. Los datos salen del registro estadístico automático (HU-25). */
export const statisticsService: IStatisticsService = {
  async getReport(filters) {
    const r = await http.get<BackendSummary>('/statistics/summary/', { query: toQuery(filters) })
    return {
      from: r.from,
      to: r.to,
      total: r.total,
      byService: points(r.by_service),
      byMonth: points(r.by_month),
      bySemester: r.by_semester ? points(r.by_semester) : undefined,
      byUserType: points(r.by_user_type),
      byProgram: points(r.by_program),
      byStatus: points(r.by_status),
      byModality: points(r.by_modality),
      uniqueUsers: r.unique_users ?? undefined,
      byDepartment: r.by_department ? points(r.by_department) : undefined,
      byServiceMonth: pointsBy(r.by_service_month),
      byServiceDepartment: pointsBy(r.by_service_department),
      byCampus: r.by_campus ? points(r.by_campus) : undefined,
      byTopic: r.by_topic ? points(r.by_topic) : undefined,
      byWeekday: r.by_weekday ? points(r.by_weekday) : undefined,
      responseHours: r.response_hours ? points(r.response_hours) : undefined,
      tabletLoans: r.tablet_loans
        ? { returned: r.tablet_loans.returned, averageHours: r.tablet_loans.average_hours, standardHours: r.tablet_loans.standard_hours, upToStandard: r.tablet_loans.up_to_standard, underOneHour: r.tablet_loans.under_one_hour }
        : undefined,
      averageRating: r.average_rating ?? null,
      rated: r.rated,
      attendees: r.attendees,
      attendeesByService: r.attendees_by_service ? points(r.attendees_by_service) : undefined,
      message: r.message ?? undefined,
    }
  },

  exportPowerBI({ from, to }) {
    return http.download('/statistics/powerbi/', { from: from || undefined, to: to || undefined })
  },
  exportReport(filters, format) {
    return http.download('/statistics/export/', { ...toQuery(filters), format }, `estadisticas_${filters.from}_${filters.to}.${format}`)
  },
}
