import { useMemo, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { ResourceResult } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Card } from '@/components/ui/Card'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { ResourceCard } from '@/components/domain/ResourceCard'
import { apiMode } from '@/config/env'
import { externalLinks } from '@/config/externalLinks'
import { qk, useQuery } from '@/hooks/useData'
import { useKoha } from '@/hooks/useKoha'
import { services } from '@/services'

/** HU-02: acceso al OPAC con el estado que informa el backend. */
function KohaCard({ q }: { q: string }) {
  const koha = useKoha()
  return (
    <Card className="flex items-start gap-4">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><Icon name="search" /></span>
      <div className="flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-extrabold">Catálogo bibliográfico (Koha OPAC)</h2>
          {koha.checking ? (
            <span className="rounded-full bg-tint px-2 py-0.5 text-[11px] font-bold text-ink-soft">Verificando…</span>
          ) : koha.available ? (
            <span className="rounded-full bg-lime-soft px-2 py-0.5 text-[11px] font-bold text-lime-ink">Disponible</span>
          ) : (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">No disponible</span>
          )}
        </div>
        <p className="mb-3 text-sm text-ink-soft">Consulta disponibilidad y sede de los libros, revistas y material de la Biblioteca. Se abre el catálogo oficial en una pestaña nueva.</p>
        {!koha.checking && !koha.available && (
          <p role="status" className="mb-3 flex gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <Icon name="alert-triangle" size={16} className="mt-0.5 shrink-0" />
            {koha.message ?? 'El catálogo en línea (OPAC) no está disponible temporalmente. Intenta de nuevo más tarde.'}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button href={q ? koha.searchUrl(q) : koha.url} size="sm" variant={koha.available ? 'primary' : 'outline'} iconRight="external-link">
            {koha.available ? 'Consultar catálogo' : 'Intentar abrir el catálogo'}
          </Button>
          {!koha.checking && !koha.available && <Button size="sm" variant="soft" icon="refresh" onClick={() => koha.recheck()}>Verificar de nuevo</Button>}
        </div>
      </div>
    </Card>
  )
}

/** Agrupa los recursos por categoría, en el orden en que llegan del backend. */
function byCategory(list: ResourceResult[]) {
  const groups = new Map<string, ResourceResult[]>()
  list.forEach((r) => groups.set(r.category, [...(groups.get(r.category) ?? []), r]))
  return [...groups]
}

export default function ResourcesPage() {
  const [params, setParams] = useSearchParams()
  const [draft, setDraft] = useState(params.get('q') ?? '')
  const q = params.get('q') ?? ''

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const p = new URLSearchParams(params)
    if (draft.trim()) p.set('q', draft.trim())
    else p.delete('q')
    setParams(p, { replace: true })
  }

  const query = useQuery({ queryKey: qk.resources, queryFn: () => services.content.listResources() })
  const results = useMemo(() => {
    const text = q.trim().toLowerCase()
    return (query.data ?? []).filter((r) => !text || `${r.title} ${r.category} ${r.description}`.toLowerCase().includes(text))
  }, [query.data, q])

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Recursos' }]}
        title="Recursos académicos"
        description="Accede en un solo lugar al catálogo, al repositorio y a las bases de datos y recursos de la Universidad."
      />

      <div className="grid gap-4 md:grid-cols-2">
        <KohaCard q={q} />
        <Card className="flex items-start gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><Icon name="library" /></span>
          <div className="flex-1">
            <h2 className="font-extrabold">Repositorio institucional</h2>
            <p className="mb-3 text-sm text-ink-soft">Consulta y accede a los trabajos de grado y documentos académicos depositados en el repositorio.</p>
            <div className="flex flex-wrap gap-2">
              <Button href={externalLinks.repository} size="sm" variant="outline" iconRight="external-link">Acceder al repositorio</Button>
              <Button to="/autoarchivo" size="sm" variant="soft" icon="upload">Cómo depositar (autoarchivo)</Button>
            </div>
          </div>
        </Card>
      </div>

      <section className="mt-8" aria-labelledby="buscador">
        <h2 id="buscador" className="mb-1 text-2xl font-extrabold">Bases de datos y recursos institucionales</h2>
        <p className="mb-3 text-sm text-ink-soft">Busca por nombre o descripción entre los recursos que publica la Biblioteca. Para libros y revistas usa el catálogo Koha.</p>
        <form onSubmit={submit} role="search" className="flex gap-2">
          <label className="flex flex-1 items-center gap-2 rounded-xl border border-line bg-white px-3">
            <Icon name="search" className="text-ink-soft" />
            <span className="sr-only">Buscar recursos</span>
            <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Busca una base de datos o un recurso…" className="h-12 w-full bg-transparent text-sm focus:outline-none" />
          </label>
          <Button type="submit" size="lg">Buscar</Button>
        </form>

        {!apiMode && (
          <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <strong>Recursos de ejemplo.</strong> Estás en el modo de demostración: estos recursos solo ilustran cómo se verá la sección.
          </p>
        )}

        <div className="mt-5">
          <QueryBoundary
            query={query}
            isEmpty={(d) => d.length === 0}
            empty={<EmptyState icon="database" title="No hay recursos académicos disponibles" description="En este momento no hay recursos académicos disponibles. Vuelve a consultar más tarde." />}
          >
            {() => results.length === 0 ? (
              <EmptyState icon="search" title="Sin resultados" description={`Ningún recurso coincide con “${q}”. Prueba con otras palabras o consulta el catálogo Koha.`} />
            ) : (
              <div className="space-y-6">
                {byCategory(results).map(([category, list]) => (
                  <div key={category}>
                    <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-brand-700">{category}</h3>
                    <div className="space-y-3">{list.map((r) => <ResourceCard key={r.id} resource={r} />)}</div>
                  </div>
                ))}
              </div>
            )}
          </QueryBoundary>
        </div>
      </section>
    </>
  )
}
