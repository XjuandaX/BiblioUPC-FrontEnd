import { useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query'
import { useToast } from '@/components/ui/Toast'

/** Claves de caché centralizadas. Al cambiar de mock a API no se modifican. */
export const qk = {
  services: ['services'] as const,
  resources: ['resources'] as const,
  resourceCategories: ['resources', 'categories'] as const,
  managedResources: ['resources', 'manage'] as const,
  activities: ['activities'] as const,
  contents: ['contents'] as const,
  published: ['published'] as const,
  settings: ['settings'] as const,
  templates: ['templates'] as const,
  notifications: (userId?: string) => ['notifications', userId] as const,
  alternatives: (spaceId: string, date: string) => ['alternatives', spaceId, date] as const,
  users: ['users'] as const,
  requests: (userId?: string) => ['requests', userId] as const,
  trainingLines: (onlyActive?: boolean) => ['trainingLines', !!onlyActive] as const,
  trainingRequests: ['trainingRequests'] as const,
  topics: (onlyActive?: boolean) => ['topics', !!onlyActive] as const,
  slots: (topicId: string, week: string) => ['slots', topicId, week] as const,
  appointments: (filter?: object) => ['appointments', filter] as const,
  spaces: ['spaces'] as const,
  loans: (filter?: object) => ['loans', filter] as const,
  tabletAvailability: (date: string, start: string, end: string) => ['loans', 'availability', date, start, end] as const,
  week: (spaceId: string, week: string) => ['week', spaceId, week] as const,
  month: (spaceId: string, month: string) => ['month', spaceId, month] as const,
  reservations: (filter?: object) => ['reservations', filter] as const,
  blocks: ['blocks'] as const,
  tablets: ['tablets'] as const,
  stats: (filters: object) => ['stats', filters] as const,
  requestDetail: (id?: string) => ['requests', 'detail', id] as const,
  trainingRequest: (id?: string) => ['trainingRequests', 'detail', id] as const,
  selfArchive: ['selfArchive'] as const,
  repositoryStatus: ['selfArchive', 'status'] as const,
  koha: ['koha'] as const,
}

export { useQuery }

/**
 * Mutación con aviso de éxito/error e invalidación de cachés.
 * `invalidate` recibe prefijos de clave (p. ej. ['reservations', 'week']).
 */
export function useAction<TVars, TResult>(
  fn: (vars: TVars) => Promise<TResult>,
  opts: {
    success?: string | ((r: TResult) => string)
    invalidate?: string[]
    onSuccess?: (r: TResult, vars: TVars) => void
    /** Si devuelve true, el error se maneja en la página y no se muestra el aviso. */
    onError?: (e: Error, vars: TVars) => boolean | void
  } = {},
) {
  const qc = useQueryClient()
  const toast = useToast()
  return useMutation({
    mutationFn: fn,
    onSuccess: (result, vars) => {
      opts.invalidate?.forEach((k) => qc.invalidateQueries({ queryKey: [k] as QueryKey }))
      // Cualquier acción puede generar una notificación para alguien: se refresca la campana.
      qc.invalidateQueries({ queryKey: ['notifications'] })
      if (opts.success) toast(typeof opts.success === 'function' ? opts.success(result) : opts.success)
      opts.onSuccess?.(result, vars)
    },
    onError: (e, vars) => {
      if (opts.onError?.(e as Error, vars) === true) return
      toast(e instanceof Error ? e.message : 'Ocurrió un error inesperado.', 'error')
    },
  })
}
