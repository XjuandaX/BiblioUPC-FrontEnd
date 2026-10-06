import type { IStatisticsService } from '../contracts'
import { buildMockStats } from '@/mocks/statistics'
import { delay } from '@/utils/misc'

export const statisticsService: IStatisticsService = {
  async getReport(filters) {
    await delay(450)
    return buildMockStats(filters)
  },
}
