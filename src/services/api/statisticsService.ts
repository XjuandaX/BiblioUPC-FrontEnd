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
  // Propuestos al backend (HU-26); opcionales hasta que existan.
  unique_users?: number
  by_department?: Series
  by_service_month?: Record<string, Series>
  by_service_department?: Record<string, Series>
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
      message: r.message ?? undefined,
    }
  },

  exportReport(filters, format) {
    return http.download('/statistics/export/', { ...toQuery(filters), format }, `estadisticas_${filters.from}_${filters.to}.${format}`)
  },
}
