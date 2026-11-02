import type { IStatisticsService } from '../contracts'
import { buildMockStats } from '@/mocks/statistics'
import { delay } from '@/utils/misc'

export const statisticsService: IStatisticsService = {
  async getReport(filters) {
    await delay(450)
    return buildMockStats(filters)
  },
  async exportReport(filters, format) {
    await delay(300)
    const r = buildMockStats(filters)
    const lines = [['Dimensión', 'Categoría', 'Total'], ...r.byService.map((p) => ['Servicio', p.label, p.value]), ...r.byMonth.map((p) => ['Mes', p.label, p.value]), ...r.byStatus.map((p) => ['Estado', p.label, p.value])]
    // En modo demostración solo se genera CSV (el Excel lo arma el backend).
    const blob = new Blob(['﻿' + lines.map((l) => l.join(';')).join('\n')], { type: 'text/csv;charset=utf-8' })
    return { blob, filename: `estadisticas_${filters.from}_${filters.to}_demo.${format === 'xlsx' ? 'csv' : format}` }
  },
}
