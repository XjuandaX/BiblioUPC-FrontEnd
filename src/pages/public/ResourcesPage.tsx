import { useState } from 'react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Card } from '@/components/ui/Card'
import { externalLinks } from '@/config/externalLinks'
import { useKoha } from '@/hooks/useKoha'
import { useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { campusLabel } from '@/config/academics'
import type { LibraryGuide } from '@/types'

/** HU-29: guías publicadas por la Biblioteca (escritas, con enlace o con PDF). Sin guías, la sección no aparece. */
function Guides() {
  const query = useQuery({ queryKey: ['guides', 'public'], queryFn: () => services.content.listGuides() })
  const [open, setOpen] = useState<string | null>(null)
  const list = query.data ?? []
  if (!list.length) return null
  return (
    <section aria-labelledby="guias" className="mt-10">
      <h2 id="guias" className="text-2xl font-extrabold">Guías de la biblioteca</h2>
      <p className="mb-4 mt-1 text-ink-soft">Orientaciones de la Biblioteca para buscar, citar y aprovechar sus servicios.</p>
      <div className="grid gap-4 md:grid-cols-2">
        {list.map((g: LibraryGuide) => (
          <Card key={g.id} className="flex items-start gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><Icon name={g.file ? 'file-text' : g.link ? 'link' : 'book-open'} /></span>
            <div className="min-w-0 flex-1">
              <h3 className="font-extrabold">{g.title}</h3>
              {g.campus && <p className="text-[11px] font-bold uppercase tracking-wider text-brand-700">Sede {campusLabel(g.campus)}</p>}
              {g.description && <p className="mt-1 text-sm text-ink-soft">{g.description}</p>}
              {g.body && open === g.id && <p className="mt-3 whitespace-pre-line rounded-xl bg-tint p-3 text-sm">{g.body}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                {g.body && <Button size="sm" variant="soft" icon={open === g.id ? 'chevron-up' : 'chevron-down'} onClick={() => setOpen(open === g.id ? null : g.id)}>{open === g.id ? 'Ocultar guía' : 'Leer guía'}</Button>}
                {g.file && <Button href={g.file.url} size="sm" variant="outline" icon="download">Descargar PDF</Button>}
                {g.link && <Button href={g.link} size="sm" variant="outline" iconRight="external-link">Abrir enlace</Button>}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </section>
  )
}

/** HU-02: acceso al OPAC con el estado que informa el backend. */
function KohaCard() {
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
            <span className="rounded-full bg-espacios-soft px-2 py-0.5 text-[11px] font-bold text-espacios-ink">Disponible</span>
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
          <Button href={koha.url} size="sm" variant={koha.available ? 'primary' : 'outline'} iconRight="external-link">
            {koha.available ? 'Consultar catálogo' : 'Intentar abrir el catálogo'}
          </Button>
          {!koha.checking && !koha.available && <Button size="sm" variant="soft" icon="refresh" onClick={() => koha.recheck()}>Verificar de nuevo</Button>}
        </div>
      </div>
    </Card>
  )
}

/** Accesos a plataformas institucionales, con el mismo formato de las tarjetas del catálogo y el repositorio. */
const institutionalCards = [
  { title: 'Universidad Popular del Cesar', icon: 'globe', desc: 'Sitio web oficial de la Universidad: noticias, programas académicos, admisiones y dependencias.', cta: 'Ir al sitio de la Universidad', href: externalLinks.university },
  { title: 'Vortal académico', icon: 'graduation-cap', desc: 'Consulta tus notas, tu horario y tu matrícula, y realiza tus trámites académicos con tu usuario institucional.', cta: 'Ingresar al Vortal', href: externalLinks.vortal },
]

export default function ResourcesPage() {
  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Recursos' }]}
        title="Recursos académicos"
        description="Accede en un solo lugar al catálogo, al repositorio, al sitio de la Universidad y al Vortal académico."
      />

      <div className="grid gap-4 md:grid-cols-2">
        <KohaCard />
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
        {institutionalCards.map((c) => (
          <Card key={c.title} className="flex items-start gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><Icon name={c.icon} /></span>
            <div className="flex-1">
              <h2 className="font-extrabold">{c.title}</h2>
              <p className="mb-3 text-sm text-ink-soft">{c.desc}</p>
              <Button href={c.href} size="sm" variant="outline" iconRight="external-link">{c.cta}</Button>
            </div>
          </Card>
        ))}
      </div>

      <Guides />
    </>
  )
}
