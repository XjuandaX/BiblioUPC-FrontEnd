import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { QueryBoundary } from '@/components/ui/States'
import { qk, useQuery } from '@/hooks/useData'
import { services } from '@/services'

export default function TrainingInfoPage() {
  const lines = useQuery({ queryKey: qk.trainingLines(true), queryFn: () => services.training.listLines(true) })

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Servicios', to: '/servicios' }, { label: 'Capacitaciones' }]}
        title={<>Capacitaciones <span className="text-violet">y formación</span></>}
        description="Solicita una capacitación para tu grupo, curso o semillero y fortalece tus competencias informacionales e investigativas."
        actions={<Button to="/mi-espacio/capacitacion/nueva" icon="send">Solicitar capacitación</Button>}
      />

      <h2 className="mb-3 text-xl font-extrabold">Líneas de formación disponibles</h2>
      <QueryBoundary query={lines}>
        {(list) => (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {list.map((l) => (
              <article key={l.id} className="rounded-2xl border border-line/70 border-t-4 border-t-violet bg-white p-5">
                <span className="grid size-10 place-items-center rounded-xl bg-violet-soft text-violet"><Icon name="graduation-cap" /></span>
                <h3 className="mt-3 font-bold">{l.name}</h3>
                <p className="mt-1 text-sm text-ink-soft">{l.description}</p>
                <p className="mt-3 text-xs font-semibold text-ink-soft">{l.durationHours} h · {l.modality}</p>
              </article>
            ))}
          </div>
        )}
      </QueryBoundary>
    </>
  )
}
