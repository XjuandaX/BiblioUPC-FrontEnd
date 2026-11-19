import type { Services } from '../contracts'
import { authService } from './authService'
import { usersService } from './usersService'
import { contentService } from './contentService'
import { requestsService } from './requestsService'
import { trainingService } from './trainingService'
import { advisoryService } from './advisoryService'
import { attendanceService } from './attendanceService'
import { spacesService } from './spacesService'
import { tabletsService } from './tabletsService'
import { statisticsService } from './statisticsService'
import { settingsService } from './settingsService'
import { notificationsService } from './notificationsService'

export const mockImplementation: Services = {
  auth: authService,
  users: usersService,
  content: contentService,
  requests: requestsService,
  training: trainingService,
  advisory: advisoryService,
  attendance: attendanceService,
  spaces: spacesService,
  tablets: tabletsService,
  statistics: statisticsService,
  settings: settingsService,
  notifications: notificationsService,
}
