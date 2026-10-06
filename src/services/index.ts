import type { Services } from './contracts'
import { mockImplementation } from './mock'

/**
 * Punto ÚNICO donde se decide la implementación de los servicios.
 * Para conectar el backend: crear `./api` (ver README) y devolver `apiServices` aquí.
 */
export const services: Services = mockImplementation

export type { Services } from './contracts'
