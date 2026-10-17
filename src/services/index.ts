import { apiMode } from '@/config/env'
import type { Services } from './contracts'
import { apiImplementation } from './api'
import { mockImplementation } from './mock'

/**
 * Punto ÚNICO donde se decide la implementación de los servicios.
 * - Con `VITE_API_URL` definida (ver `.env.development`): modo API, mezclado con datos de ejemplo
 *   en lo que el backend aún no tiene.
 * - Sin ella (`npm run dev:mock`): todo con datos de ejemplo.
 */
export const services: Services = apiMode ? apiImplementation : mockImplementation

export type { Services } from './contracts'
