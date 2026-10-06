import { EmptyState } from '@/components/ui/States'
import { Button } from '@/components/ui/Button'

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl py-16">
      <EmptyState icon="search" title="Página no encontrada" description="La dirección que buscas no existe o fue movida." action={<Button to="/">Volver al inicio</Button>} />
    </div>
  )
}
