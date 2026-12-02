import type { Services } from '../contracts'
import { advisoryService } from './advisoryService'
import { authService } from './authService'
import { contentService } from './contentService'
import { attendanceService } from './attendanceService'
import { notificationsService } from './notificationsService'
import { requestsService } from './requestsService'
import { settingsService } from './settingsService'
import { spacesService } from './spacesService'
import { statisticsService } from './statisticsService'
import { tabletsService } from './tabletsService'
import { trainingService } from './trainingService'
import { usersService } from './usersService'

export const apiImplementation: Services = {
  auth: authService,
  users: usersService,
  content: contentService,
  training: trainingService,
  settings: settingsService,
  requests: requestsService,
  advisory: advisoryService,
  attendance: attendanceService,
  spaces: spacesService,
  tablets: tabletsService,
  statistics: statisticsService,
  notifications: notificationsService,
}
