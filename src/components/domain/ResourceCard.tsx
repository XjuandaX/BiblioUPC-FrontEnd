import type { ResourceResult } from '@/types'
import { Button } from '@/components/ui/Button'
import { externalLinks } from '@/config/externalLinks'

/** Resultado de búsqueda de recursos. El botón apunta al Vortal hasta tener integración real. */
export function ResourceCard({ resource }: { resource: ResourceResult }) {
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-line/70 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-brand-700">{resource.type}</span>
          <span className="text-ink-soft">{resource.source}</span>
        </div>
        <h3 className="font-bold">{resource.title}</h3>
        <p className="text-sm text-ink-soft">{resource.author}</p>
        <p className="mt-1 text-sm text-ink-soft">{resource.description}</p>
      </div>
      {resource.requiresLogin ? (
        <Button to="/login" variant="outline" size="sm" iconRight="arrow-right" className="shrink-0">Inicia sesión para acceder</Button>
      ) : (
        <Button href={resource.url ?? externalLinks.vortal} variant="outline" size="sm" iconRight="external-link" className="shrink-0">
          Consultar recurso
        </Button>
      )}
    </article>
  )
}
