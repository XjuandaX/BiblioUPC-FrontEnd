import type { Services } from '../contracts'
import { mockImplementation } from '../mock'
import { authService } from './authService'
import { contentService } from './contentService'
import { settingsService } from './settingsService'
import { trainingService } from './trainingService'
import { usersService } from './usersService'

/**
 * MODO MIXTO: lo que el backend ya expone se consume de la API real; lo demás
 * (asesorías, espacios, tablets, estadísticas, actividades, "Mis solicitudes") sigue con datos de ejemplo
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
}
