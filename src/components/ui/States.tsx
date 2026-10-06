import type { ReactNode } from 'react'
import { Icon } from './Icon'
import { Button } from './Button'

export function EmptyState({ icon = 'info', title, description, action }: { icon?: string; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-tint text-brand-700"><Icon name={icon} size={22} /></span>
      <h3 className="text-base font-bold">{title}</h3>
      {description && <p className="max-w-md text-sm text-ink-soft">{description}</p>}
      {action}
    </div>
  )
}

export function LoadingState({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-12 text-sm text-ink-soft">
      <span className="size-5 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
      {label}
    </div>
  )
}

export function ErrorState({ message = 'No pudimos cargar la información.', onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-red-100 text-red-600"><Icon name="alert-triangle" size={22} /></span>
      <p className="text-sm font-medium text-red-800">{message}</p>
      {onRetry && <Button variant="dangerSoft" size="sm" icon="refresh" onClick={onRetry}>Reintentar</Button>}
    </div>
  )
}

/** Resuelve loading / error / vacío para una consulta de react-query. */
export function QueryBoundary<T>({
  query,
  children,
  isEmpty,
  empty,
}: {
  query: { data?: T; isLoading: boolean; isError: boolean; refetch: () => unknown }
  children: (data: T) => ReactNode
  isEmpty?: (data: T) => boolean
  empty?: ReactNode
}) {
  if (query.isLoading) return <LoadingState />
  if (query.isError || query.data === undefined) return <ErrorState onRetry={() => query.refetch()} />
  if (isEmpty?.(query.data)) return <>{empty}</>
  return <>{children(query.data)}</>
}
