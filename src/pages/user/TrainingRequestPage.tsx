import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { TrainingRequestForm } from '@/components/domain/TrainingRequestForm'

/** RF10: solicitud de capacitación (página independiente; el mismo formulario está en /capacitaciones). */
export default function TrainingRequestPage() {
  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Capacitaciones', to: '/capacitaciones' }, { label: 'Solicitar capacitación' }]}
        title="Solicitar una capacitación"
        description="Cuéntanos qué necesitas y el equipo de la Biblioteca revisará tu solicitud."
      />
      <Card className="max-w-3xl" data-upecito="formulario">
        <TrainingRequestForm showCancel />
      </Card>
    </>
  )
}
