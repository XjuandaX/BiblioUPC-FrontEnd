import { useLocation } from 'react-router-dom'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardHeading } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { QueryBoundary } from '@/components/ui/States'
import { TrainingRequestForm } from '@/components/domain/TrainingRequestForm'
import { useAuth } from '@/context/AuthContext'
import { qk, useQuery } from '@/hooks/useData'
import { services } from '@/services'

/** Capacitaciones: el formulario de solicitud ocupa la parte principal y las líneas de formación van a la derecha. */
export default function TrainingInfoPage() {
  const { user } = useAuth()
  const location = useLocation()
  const lines = useQuery({ queryKey: qk.trainingLines(true), queryFn: () => services.training.listLines(true) })

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Servicios', to: '/servicios' }, { label: 'Capacitaciones' }]}
        title={<>Capacitaciones <span className="text-violet">y formación</span></>}
        description="Estudiantes, docentes y administrativos pueden solicitar una capacitación para su grupo, curso, semillero o dependencia y fortalecer sus competencias informacionales e investigativas."
      />

      <div className="grid items-start gap-6 lg:grid-cols-[1.7fr_1fr]">
        <Card className="border-t-4 border-t-violet">
          <CardHeading icon="send" title="Solicitar una capacitación" subtitle="Cuéntanos qué necesitas y el equipo de la Biblioteca revisará tu solicitud." />
          {user ? (
            <TrainingRequestForm />
          ) : (
            <div className="rounded-2xl bg-tint p-8 text-center">
              <span className="mx-auto grid size-12 place-items-center rounded-full bg-white text-brand-700"><Icon name="lock" size={22} /></span>
              <h3 className="mt-3 text-lg font-bold">Inicia sesión para solicitar una capacitación</h3>
              <p className="mx-auto mt-1 max-w-md text-sm text-ink-soft">Necesitas tu cuenta institucional para enviar la solicitud y consultar su estado.</p>
              <Button to="/login" state={{ from: location.pathname }} className="mt-5" icon="user">Iniciar sesión</Button>
            </div>
          )}
        </Card>

        <aside aria-labelledby="lineas">
          <h2 id="lineas" className="mb-3 text-lg font-extrabold">Líneas de formación</h2>
          <QueryBoundary query={lines}>
            {(list) => list.length === 0 ? (
              <p className="rounded-2xl bg-tint p-4 text-sm text-ink-soft">La Biblioteca aún no ha publicado líneas de formación.</p>
            ) : (
              <ul className="space-y-3">
                {list.map((l) => (
                  <li key={l.id} className="rounded-2xl border border-line/70 border-l-4 border-l-violet bg-white p-4">
                    <div className="flex items-start gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-violet-soft text-violet"><Icon name="graduation-cap" size={18} /></span>
                      <div>
                        <h3 className="font-bold leading-tight">{l.name}</h3>
                        <p className="mt-1 text-sm text-ink-soft">{l.description}</p>
                        {(l.durationHours || l.modality) && <p className="mt-2 text-xs font-semibold text-ink-soft">{[l.durationHours && `${l.durationHours} h`, l.modality].filter(Boolean).join(' · ')}</p>}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </QueryBoundary>

          <div className="mt-6 rounded-2xl border border-line/70 bg-white p-4">
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-100 text-brand-700"><Icon name="upload" size={18} /></span>
              <div>
                <h3 className="font-bold leading-tight">¿Vas a depositar tu trabajo de grado?</h3>
                <p className="mt-1 text-sm text-ink-soft">Consulta la guía de autoarchivo: requisitos, formatos y metadatos para publicarlo en el Repositorio Institucional.</p>
                <Button to="/autoarchivo" size="sm" variant="outline" className="mt-3" iconRight="arrow-right">Ver guía de autoarchivo</Button>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </>
  )
}
