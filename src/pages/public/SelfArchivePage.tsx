import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardHeading } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { QueryBoundary } from '@/components/ui/States'
import { externalLinks } from '@/config/externalLinks'
import { qk, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { fmtDateTime } from '@/utils/dates'

/** HU-11: guía de autoarchivo y acceso al depósito del Repositorio Institucional. */
export default function SelfArchivePage() {
  const info = useQuery({ queryKey: qk.selfArchive, queryFn: () => services.content.getSelfArchive() })
  // El depósito se hace en el Repositorio Institucional (sitio externo), no en BiblioUPC.
  const depositUrl = info.data?.repositoryUrl || externalLinks.repository

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Recursos', to: '/recursos' }, { label: 'Autoarchivo' }]}
        title={<>Autoarchivo <span className="text-brand-700">en el Repositorio</span></>}
        description="Cómo depositar tu trabajo de grado o tu producción académica en el Repositorio Institucional: requisitos, formatos y metadatos. El depósito se realiza desde el propio Repositorio."
      />

      <div className="grid items-start gap-6 lg:grid-cols-[1.7fr_1fr]">
        <Card>
          <QueryBoundary query={info}>
            {(data) =>
              data.guide ? (
                <>
                  <CardHeading icon="file-text" title={data.guide.title} subtitle={data.guide.updatedAt ? `Actualizada: ${fmtDateTime(data.guide.updatedAt)}` : undefined} />
                  <div className="whitespace-pre-line leading-relaxed text-ink">{data.guide.body}</div>
                </>
              ) : (
                <div className="rounded-2xl bg-tint p-8 text-center">
                  <span className="mx-auto grid size-12 place-items-center rounded-full bg-white text-brand-700"><Icon name="info" size={22} /></span>
                  <h2 className="mt-3 text-lg font-bold">Guía en preparación</h2>
                  <p className="mx-auto mt-1 max-w-md text-sm text-ink-soft">{data.message ?? 'La guía de autoarchivo aún no está publicada.'}</p>
                </div>
              )
            }
          </QueryBoundary>
        </Card>

        <aside className="space-y-4">
          <Card className="border-t-4 border-t-brand-600">
            <CardHeading icon="library" title="Repositorio Institucional" subtitle="Depósito de trabajos y producción académica" />
            <p className="text-sm text-ink-soft">
              El autoarchivo no se hace en BiblioUPC: el depósito se diligencia directamente en el Repositorio Institucional de la Universidad, siguiendo esta guía.
            </p>
            <Button href={depositUrl} className="mt-4 w-full" iconRight="external-link">Ir al Repositorio Institucional</Button>
          </Card>
          <Card>
            <CardHeading icon="headset" title="¿Necesitas ayuda?" />
            <p className="text-sm text-ink-soft">Agenda una asesoría o solicita una capacitación para tu grupo sobre publicación y depósito.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button to="/asesorias" size="sm" variant="soft">Asesorías</Button>
              <Button to="/capacitaciones" size="sm" variant="soft">Capacitaciones</Button>
            </div>
          </Card>
        </aside>
      </div>
    </>
  )
}
