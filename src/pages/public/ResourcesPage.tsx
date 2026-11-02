import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { ResourceResult } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Segmented } from '@/components/ui/Segmented'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Card } from '@/components/ui/Card'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { ResourceCard } from '@/components/domain/ResourceCard'
import { apiMode } from '@/config/env'
import { externalLinks, kohaSearchUrl } from '@/config/externalLinks'
import { qk, useQuery } from '@/hooks/useData'
import { services } from '@/services'

type Filter = ResourceResult['type'] | 'Todas'
const filters: Filter[] = ['Todas', 'Libro', 'Artículo', 'Tesis', 'Recurso académico', 'Base de datos']
const filterLabels: Record<Filter, string> = {
  Todas: 'Todas', Libro: 'Libros', Artículo: 'Artículos', Tesis: 'Tesis', 'Recurso académico': 'Recursos académicos', 'Base de datos': 'Bases de datos',
}

export default function ResourcesPage() {
  const [params, setParams] = useSearchParams()
  const [draft, setDraft] = useState(params.get('q') ?? '')
  const q = params.get('q') ?? ''
  const type = (params.get('tipo') as Filter) || 'Todas'

  const update = (next: { q?: string; tipo?: string }) => {
    const p = new URLSearchParams(params)
    Object.entries(next).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)))
    setParams(p, { replace: true })
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    update({ q: draft })
  }

  const query = useQuery({ queryKey: qk.resources(q, type), queryFn: () => services.content.searchResources(q, type) })

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Recursos' }]}
        title="Recursos académicos"
        description="Busca en un solo lugar y accede al catálogo, al repositorio y a las bases de datos de la Universidad."
      />

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex items-start gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><Icon name="search" /></span>
          <div className="flex-1">
            <h2 className="font-extrabold">Catálogo bibliográfico (Koha OPAC)</h2>
            <p className="mb-3 text-sm text-ink-soft">Consulta disponibilidad y sede de los libros, revistas y material de la Biblioteca. Se abre el catálogo oficial.</p>
            <Button href={q ? kohaSearchUrl(q) : externalLinks.koha} size="sm" iconRight="external-link">Consultar catálogo</Button>
          </div>
        </Card>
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
        <h2 id="buscador" className="mb-3 text-2xl font-extrabold">¿Qué estás buscando?</h2>
        <form onSubmit={submit} role="search" className="flex gap-2">
          <label className="flex flex-1 items-center gap-2 rounded-xl border border-line bg-white px-3">
            <Icon name="search" className="text-ink-soft" />
            <span className="sr-only">Buscar recursos</span>
            <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Busca libros, artículos, autores o temas…" className="h-12 w-full bg-transparent text-sm focus:outline-none" />
          </label>
          <Button type="submit" size="lg">Buscar</Button>
        </form>
        <Segmented
          label="Filtrar por tipo"
          className="mt-4"
          value={type}
          onChange={(v) => update({ tipo: v === 'Todas' ? '' : v })}
          options={filters.map((f) => ({ value: f, label: filterLabels[f] }))}
        />

        <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {apiMode ? (
            <><strong>Recursos de la Biblioteca.</strong> Se muestran los recursos configurados en el sistema; si todavía no hay ninguno cargado, verás resultados de ejemplo.</>
          ) : (
            <><strong>Resultados de ejemplo.</strong> Aún no existe integración con las bases de datos: estos resultados solo ilustran cómo se verá la búsqueda centralizada.</>
          )}
        </p>

        <div className="mt-5 space-y-3">
          <QueryBoundary
            query={query}
            isEmpty={(d) => d.length === 0}
            empty={<EmptyState icon="search" title="Sin resultados" description="Prueba con otras palabras clave o cambia el filtro de tipo." />}
          >
            {(list) => list.map((r) => <ResourceCard key={r.id} resource={r} />)}
          </QueryBoundary>
        </div>
      </section>
    </>
  )
}
