import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardHeading } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { LoadingState, QueryBoundary } from '@/components/ui/States'
import { qk, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { fmtDateTime } from '@/utils/dates'

const TITULOS: Record<string, string> = {
  Procedimiento: 'Pasos',
  Requisitos: 'Antes de depositar',
  Formatos: 'Formatos',
  Metadatos: 'Datos que te pedirán (metadatos)',
}

type SeccionGuia = { titulo: string; items: string[] }

function leerGuia(body: string) {
  const secciones: SeccionGuia[] = []
  let actual: SeccionGuia | undefined
  let pdf: string | undefined

  for (const linea of body.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)) {
    const encabezado = /^##\s+(.+)$/.exec(linea)
    if (encabezado) {
      actual = { titulo: encabezado[1], items: [] }
      if (actual.titulo !== 'Instructivo') secciones.push(actual)
      continue
    }

    const item = linea.replace(/^[-•]\s+/, '')
    if (actual?.titulo === 'Instructivo') {
      if (/^https:\/\/\S+$/.test(item)) pdf = item
      continue
    }
    actual?.items.push(item)
  }

  return { secciones: secciones.filter((seccion) => seccion.items.length), pdf }
}

function Enlazado({ texto }: { texto: string }) {
  const partes = texto.split(/(https:\/\/[^\s)]+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g)

  return (
    <>
      {partes.map((parte, i) => {
        if (i % 2 === 0) return parte
        if (parte.startsWith('https://')) {
          return <a key={i} href={parte} target="_blank" rel="noreferrer" className="text-brand-700 underline">{parte}</a>
        }
        return <a key={i} href={'mailto:' + parte} className="text-brand-700 underline">{parte}</a>
      })}
    </>
  )
}

function GuiaAutoarchivo({ body }: { body: string }) {
  const { secciones, pdf } = leerGuia(body)
  if (!secciones.length && !pdf) {
    return <div className="whitespace-pre-line leading-relaxed text-ink">{body}</div>
  }

  return (
    <div className="space-y-5">
      {secciones.map(({ titulo, items }, indice) => {
        const Lista = titulo === 'Procedimiento' ? 'ol' : 'ul'
        return (
          <section key={indice}>
            <h3 className="mb-2 font-semibold text-ink">{TITULOS[titulo] ?? titulo}</h3>
            {titulo === 'Metadatos' ? (
              <div className="flex flex-wrap gap-2">
                {items.map((item, i) => <span key={i} className="rounded-full bg-tint px-3 py-1 text-sm">{item}</span>)}
              </div>
            ) : (
              <Lista className={Lista === 'ol' ? 'list-decimal space-y-1 pl-5 text-ink' : 'list-disc space-y-1 pl-5 text-ink'}>
                {items.map((item, i) => <li key={i}><Enlazado texto={item} /></li>)}
              </Lista>
            )}
          </section>
        )
      })}
      {pdf && (
        <Button href={pdf} variant="soft" icon="file-text" className="max-w-full !h-auto min-h-10 !whitespace-normal py-2">
          Descargar el instructivo completo (PDF)
        </Button>
      )}
    </div>
  )
}

/** HU-11: guía de autoarchivo y acceso al depósito del Repositorio Institucional. */
export default function SelfArchivePage() {
  const info = useQuery({ queryKey: qk.selfArchive, queryFn: () => services.content.getSelfArchive() })
  const status = useQuery({ queryKey: qk.repositoryStatus, queryFn: () => services.content.getRepositoryStatus() })
  const depositUrl = status.data?.url ?? info.data?.repositoryUrl ?? null

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Recursos', to: '/recursos' }, { label: 'Autoarchivo' }]}
        title={<>Autoarchivo <span className="text-brand-700">en el Repositorio</span></>}
        description="Cómo depositar tu trabajo de grado o tu producción académica en el Repositorio Institucional: requisitos, formatos y metadatos."
      />

      <div className="grid items-start gap-6 lg:grid-cols-[1.7fr_1fr]">
        <Card>
          <QueryBoundary query={info}>
            {(data) =>
              data.guide ? (
                <>
                  <CardHeading icon="file-text" title={data.guide.title} subtitle={data.guide.updatedAt ? `Actualizada: ${fmtDateTime(data.guide.updatedAt)}` : undefined} />
                  <GuiaAutoarchivo body={data.guide.body} />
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
            {status.isLoading ? (
              <LoadingState label="Verificando disponibilidad…" />
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <StatusBadge status={status.data?.available ? 'Disponible' : 'No disponible'} />
                  <button type="button" onClick={() => void status.refetch()} className="text-xs font-semibold text-brand-700 hover:underline" disabled={status.isFetching}>
                    {status.isFetching ? 'Verificando…' : 'Verificar de nuevo'}
                  </button>
                </div>
                {!status.data?.available && <p className="mt-3 text-sm text-ink-soft">{status.data?.message ?? 'No fue posible verificar el repositorio.'}</p>}
                {depositUrl ? (
                  <Button href={depositUrl} className="mt-4 w-full" iconRight="external-link" variant={status.data?.available ? 'primary' : 'outline'}>Ir a depositar</Button>
                ) : (
                  <p className="mt-3 text-xs text-ink-soft">La Biblioteca aún no ha configurado la dirección de depósito.</p>
                )}
              </>
            )}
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
