import { PageHeader } from '@/components/ui/PageHeader'
import { QueryBoundary } from '@/components/ui/States'
import { NoServices, ServiceCard } from '@/components/domain/ServiceCard'
import { qk, useQuery } from '@/hooks/useData'
import { services } from '@/services'

export default function ServicesPage() {
  const query = useQuery({ queryKey: qk.services, queryFn: () => services.content.listServices() })
  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Servicios' }]}
        title="Servicios de la Biblioteca"
        description="Todo lo que ofrece la Biblioteca en un solo lugar: qué es, para quién, cómo se solicita y en qué horario."
      />
      <QueryBoundary query={query} isEmpty={(d) => d.length === 0} empty={<NoServices />}>
        {(list) => (
          <div className="grid gap-5 md:grid-cols-2">
            {list.map((s) => <ServiceCard key={s.id} service={s} detailed />)}
          </div>
        )}
      </QueryBoundary>
    </>
  )
}
