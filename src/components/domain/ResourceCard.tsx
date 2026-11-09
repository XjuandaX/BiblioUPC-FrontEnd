import type { ResourceResult } from '@/types'
import { Button } from '@/components/ui/Button'

/** Recurso académico publicado (HU-03): abre su enlace o pide iniciar sesión si el backend no lo entrega. */
export function ResourceCard({ resource }: { resource: ResourceResult }) {
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-line/70 bg-white p-5 shadow-[0_1px_3px_rgba(19,27,46,0.04)] transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg hover:border-brand-300 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded-full bg-brand-50 px-2.5 py-0.5 font-bold text-brand-700">{resource.category}</span>
          {resource.requiresLogin && <span className="text-ink-soft">Requiere cuenta institucional</span>}
        </div>
        <h3 className="font-heading font-bold">{resource.title}</h3>
        {resource.description && <p className="mt-1 text-sm text-ink-soft">{resource.description}</p>}
      </div>
      {resource.requiresLogin || !resource.url ? (
        <Button to="/login" state={{ from: '/recursos' }} variant="outline" size="sm" iconRight="arrow-right" className="shrink-0">Inicia sesión para acceder</Button>
      ) : (
        <Button href={resource.url} variant="outline" size="sm" iconRight="external-link" className="shrink-0">
          Consultar recurso
        </Button>
      )}
    </article>
  )
}
