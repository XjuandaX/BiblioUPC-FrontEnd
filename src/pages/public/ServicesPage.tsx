import { PageHeader } from '@/components/ui/PageHeader'
import { QueryBoundary } from '@/components/ui/States'
import { ServiceCard } from '@/components/domain/ServiceCard'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { externalLinks } from '@/config/externalLinks'
import { qk, useQuery } from '@/hooks/useData'
import { services } from '@/services'

export default function ServicesPage() {
  const query = useQuery({ queryKey: qk.services, queryFn: () => services.content.listServices() })
  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Servicios' }]}
        title="Servicios del CRAI"
        description="Todo lo que ofrece la Biblioteca en un solo lugar: qué es, para quién, cómo se solicita y en qué horario."
      />
      <QueryBoundary query={query}>
        {(list) => (
          <div className="grid gap-5 md:grid-cols-2">
            {list.map((s) => <ServiceCard key={s.id} service={s} detailed />)}
          </div>
        )}
      </QueryBoundary>

      <h2 className="mb-4 mt-12 text-2xl font-extrabold">Recursos conectados</h2>
      <div className="grid gap-5 md:grid-cols-3">
        <Card className="flex flex-col">
          <h3 className="font-bold">Catálogo bibliográfico (Koha)</h3>
          <p className="mb-4 mt-1 flex-1 text-sm text-ink-soft">Consulta disponibilidad y sede del material bibliográfico.</p>
          <Button href={externalLinks.koha} size="sm" iconRight="external-link">Consultar catálogo</Button>
        </Card>
        <Card className="flex flex-col">
          <h3 className="font-bold">Repositorio institucional</h3>
          <p className="mb-4 mt-1 flex-1 text-sm text-ink-soft">Trabajos de grado y documentos académicos depositados.</p>
          <Button href={externalLinks.repository} size="sm" variant="outline" iconRight="external-link">Acceder al repositorio</Button>
        </Card>
        <Card className="flex flex-col">
          <h3 className="font-bold">Recursos académicos</h3>
          <p className="mb-4 mt-1 flex-1 text-sm text-ink-soft">Busca en un solo lugar libros, artículos y bases de datos.</p>
          <Button to="/recursos" size="sm" variant="soft" iconRight="arrow-right">Buscar recursos</Button>
        </Card>
      </div>
    </>
  )
}
