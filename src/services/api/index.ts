import type { Services } from '../contracts'
import { mockImplementation } from '../mock'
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

/**
 * MODO MIXTO: lo que el backend ya expone se consume de la API real; lo demás
 * (las actividades de la Biblioteca) sigue con datos de ejemplo
 * hasta que el equipo de backend publique esos endpoints. Para pasar un módulo a la API basta con
 * implementar su servicio en esta carpeta y agregarlo aquí.
 */
export const apiImplementation: Services = {
  ...mockImplementation,
  auth: authService,
  users: usersService,
  content: contentService,
  training: trainingService,
  settings: settingsService,
  requests: requestsService,
  // Asesorías sin datos de muestra: el backend trae temas de demostración (fixtures/advisories_demo.json).
  advisory: advisoryService,
  attendance: attendanceService,
  spaces: spacesService,
  // Sin tablets ni préstamos de muestra: con la base vacía la gestión muestra la bandeja vacía (fixtures/tablets_demo.json).
  tablets: tabletsService,
  statistics: statisticsService,
  notifications: notificationsService,
}
