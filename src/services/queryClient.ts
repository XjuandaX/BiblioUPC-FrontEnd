import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '@/services/api/http'

const MINUTE = 60_000

/**
 * Caché en memoria compartida por toda la aplicación (no se persiste en el navegador).
 * - Los datos se consideran frescos 5 minutos: navegar entre pantallas no repite la petición.
 * - Se conservan 10 minutos sin uso.
 * - Un reintento como máximo, y ninguno ante errores del cliente (401, 403, 404, 409…).
 * Las mutaciones (useAction) invalidan solo las claves afectadas.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * MINUTE,
      gcTime: 10 * MINUTE,
      refetchOnWindowFocus: false,
      retry: (failures, error) => failures < 1 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
  },
})
