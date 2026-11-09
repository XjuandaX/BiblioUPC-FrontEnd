import { useState, type FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { QueryBoundary } from '@/components/ui/States'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { NoServices, ServiceCard } from '@/components/domain/ServiceCard'
import { externalLinks } from '@/config/externalLinks'
import { qk, useQuery } from '@/hooks/useData'
import { useKoha } from '@/hooks/useKoha'
import { services } from '@/services'
import { cn } from '@/utils/misc'
import { fmt, fmtTime, today } from '@/utils/dates'

type SearchMode = 'general' | 'bases' | 'catalogo' | 'repositorio'
const modes: { key: SearchMode; label: string; icon: string }[] = [
  { key: 'general', label: 'Búsqueda general', icon: 'search' },
  { key: 'bases', label: 'Bases de datos', icon: 'database' },
  { key: 'catalogo', label: 'Catálogo OPAC', icon: 'book-open' },
  { key: 'repositorio', label: 'Repositorio institucional', icon: 'library' },
]

function HeroSearch() {
  const [mode, setMode] = useState<SearchMode>('general')
  const [q, setQ] = useState('')
  const navigate = useNavigate()
  const koha = useKoha()

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (mode === 'catalogo') window.location.href = koha.searchUrl(q)
    else if (mode === 'repositorio') window.location.href = externalLinks.repository
    else navigate(q.trim() ? `/recursos?q=${encodeURIComponent(q.trim())}` : '/recursos')
  }

  return (
    <form
      onSubmit={submit}
      className="relative rounded-2xl border-2 border-brand-200/90 bg-white p-5 shadow-xl ring-4 ring-brand-500/10 transition-all duration-300 hover:border-brand-400 hover:shadow-2xl"
      role="search"
    >
      <div className="mb-3.5 flex flex-wrap gap-2" role="radiogroup" aria-label="Dónde buscar">
        {modes.map((m) => (
          <button
            key={m.key}
            type="button"
            role="radio"
            aria-checked={mode === m.key}
            onClick={() => setMode(m.key)}
            className={cn(
              'flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all duration-200 ease-out cursor-pointer',
              'hover:scale-[1.03] active:scale-[0.97]',
              mode === m.key
                ? 'bg-brand-600 text-white shadow-md ring-2 ring-brand-700/30'
                : 'bg-tint/70 text-ink-soft hover:bg-brand-50 hover:text-brand-800'
            )}
          >
            <Icon name={m.icon} size={13} />
            {m.label}
          </button>
        ))}
      </div>
      <div className="flex gap-2.5">
        <label className="flex flex-1 items-center gap-3 rounded-xl border border-line bg-canvas/80 px-4 transition-all duration-200 focus-within:border-brand-600 focus-within:bg-white focus-within:ring-2 focus-within:ring-brand-500/20">
          <Icon name="search" className="text-brand-600" size={20} />
          <span className="sr-only">Buscar recursos bibliográficos</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Busca libros, artículos científicos, tesis, revistas académicas…"
            className="h-12 w-full bg-transparent text-sm font-medium text-ink focus:outline-none placeholder:text-ink-soft/70"
          />
        </label>
        <Button type="submit" size="lg" className="px-6 shadow-md hover:shadow-lg">
          Buscar
        </Button>
      </div>
      <div className="mt-3 flex items-center justify-between text-xs text-ink-soft">
        <p>
          {mode === 'catalogo'
            ? koha.available
              ? 'Conectando con el catálogo Koha (OPAC) de la Universidad.'
              : koha.message ?? 'El catálogo en línea (OPAC) no está disponible temporalmente.'
            : mode === 'repositorio'
              ? 'Consulta la producción científica y académica en el repositorio institucional.'
              : 'Consejo: puedes buscar por autor, título, ISBN o temas de investigación.'}
        </p>
        <span className="hidden sm:inline-block font-semibold text-brand-700">
          Acceso Abierto UPC
        </span>
      </div>
    </form>
  )
}

const resourceCards = [
  {
    name: 'Catálogo bibliográfico',
    tag: 'Catálogo Koha OPAC',
    desc: 'Consulta el fondo bibliográfico físico y digital de la Universidad Popular del Cesar.',
    cta: 'Consultar catálogo',
    href: externalLinks.koha,
    koha: true,
    icon: 'search',
    primary: true,
  },
  {
    name: 'Repositorio institucional',
    tag: 'Producción académica',
    desc: 'Accede a tesis, trabajos de grado e investigaciones depositadas por docentes y egresados.',
    cta: 'Acceder al repositorio',
    href: externalLinks.repository,
    icon: 'library',
    primary: false,
  },
  {
    name: 'Bases de datos académicas',
    tag: 'Recursos suscritos',
    desc: 'Plataformas científicas multidisciplinarias suscritas para docencia e investigación.',
    cta: 'Consultar bases de datos',
    to: '/recursos',
    icon: 'database',
    primary: true,
  },
  {
    name: 'Guías y recursos de apoyo',
    tag: 'Instructivos & normas',
    desc: 'Normas APA, IEEE, Vancouver y herramientas metodológicas para trabajos académicos.',
    cta: 'Ver recursos',
    to: '/recursos',
    icon: 'book-open',
    primary: false,
  },
]

export default function HomePage() {
  const servicesQuery = useQuery({ queryKey: qk.services, queryFn: () => services.content.listServices() })
  const published = useQuery({ queryKey: qk.published, queryFn: () => services.content.listPublished() })
  const avisos = published.data?.filter((c) => c.type === 'Aviso') ?? []
  const activitiesQuery = useQuery({ queryKey: qk.activities, queryFn: () => services.content.listActivities() })
  const koha = useKoha()

  return (
    <div className="space-y-16 animate-fade-in">
      {avisos.length > 0 && (
        <ul aria-label="Avisos" className="-mt-2 space-y-2 animate-slide-up">
          {avisos.map((a) => (
            <li
              key={a.id}
              className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50/90 px-5 py-3.5 text-sm text-amber-950 shadow-sm"
            >
              <Icon name="alert-triangle" size={20} className="mt-0.5 shrink-0 text-amber-700" />
              <span>
                <strong className="font-bold">{a.title}.</strong> {a.body}
              </span>
            </li>
          ))}
        </ul>
      )}

      {/* Portada Hero con atmósfera institucional envolvente */}
      <section className="relative overflow-hidden rounded-3xl border border-brand-200/90 bg-gradient-to-br from-brand-50/90 via-white to-brand-50/50 p-6 sm:p-10 shadow-lg animate-slide-up">
        {/* Glow decorativo sutil en verdes institucionales */}
        <div className="pointer-events-none absolute -right-20 -top-20 size-80 rounded-full bg-brand-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -left-20 -bottom-20 size-80 rounded-full bg-lime/15 blur-3xl" />

        <div className="relative grid items-center gap-8 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-300 bg-white px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-brand-700 shadow-xs">
              <span className="size-2 rounded-full bg-brand-500 animate-pulse" />
              Universidad Popular del Cesar · BiblioUPC
            </div>
            <h1 className="mt-4 font-heading text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl text-ink">
              Tu biblioteca universitaria, <br />
              <span className="bg-gradient-to-r from-brand-700 via-brand-600 to-brand-500 bg-clip-text text-transparent">
                más cerca de ti
              </span>
            </h1>
            <p className="mt-4 max-w-xl text-lg leading-relaxed text-ink-soft">
              Encuentra servicios, recursos digitales y espacios académicos para potenciar tu formación e investigación con el sello de calidad Upecista.
            </p>
            <div className="mt-6 flex flex-wrap gap-3.5">
              <Button href="#servicios" iconRight="chevron-down" size="lg" className="shadow-md">
                Explorar servicios
              </Button>
              <Button to="/recursos" variant="outline" size="lg" icon="library">
                Ver recursos digitales
              </Button>
            </div>
            <div className="mt-8">
              <HeroSearch />
            </div>
          </div>

          <div className="hidden lg:block relative group">
            <div className="overflow-hidden rounded-3xl border-2 border-white shadow-2xl ring-4 ring-brand-200/60 transition-transform duration-500 group-hover:scale-[1.01]">
              <img
                src="/hero.jpg"
                alt="Campus de la Universidad Popular del Cesar con el letrero Yo amo UPC"
                className="aspect-[4/3] w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-80" />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider drop-shadow-md">
                  <Icon name="map-pin" size={14} className="text-lime" /> Campus Sabanas · Valledupar
                </span>
                <span className="rounded-full bg-white/20 backdrop-blur-md px-3 py-1 text-[11px] font-semibold">
                  Educación y Futuro
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Banner de Novedad Institucional con degrade UPC enriquecido */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-brand-950 via-brand-900 to-brand-700 p-8 text-white shadow-xl sm:p-10 border border-brand-700/50">
        <div className="pointer-events-none absolute -right-12 -top-12 size-60 rounded-full bg-lime/20 blur-2xl" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="max-w-2xl">
            <span className="inline-block rounded-full border border-lime/50 bg-white/10 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-lime shadow-xs">
              Novedad BiblioUPC 2024
            </span>
            <h2 className="mt-3 font-heading text-2xl font-extrabold sm:text-3xl leading-snug text-white">
              Nuevos recursos bibliográficos y bases de datos a tu disposición
            </h2>
            <p className="mt-2 text-brand-100 text-sm sm:text-base leading-relaxed">
              Colecciones actualizadas con acceso libre y remoto para toda la comunidad de estudiantes, docentes e investigadores de la UPC.
            </p>
          </div>
          <div className="shrink-0">
            <Button
              to="/recursos"
              variant="accent"
              size="lg"
              className="!bg-lime !text-brand-950 font-extrabold shadow-lg hover:shadow-xl hover:scale-105 transition-all"
              iconRight="arrow-right"
            >
              ¡Accede aquí!
            </Button>
          </div>
        </div>
      </section>

      {/* Sección Servicios con tarjetas destacadas */}
      <section id="servicios" className="scroll-mt-32">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 border-b border-brand-100 pb-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-brand-700">
              Atención integral
            </p>
            <h2 className="font-heading text-3xl font-extrabold text-ink">
              Servicios de la Biblioteca
            </h2>
          </div>
          <p className="text-sm text-ink-soft max-w-md">
            Conoce los servicios presenciales y digitales disponibles y solicítalos de manera ágil.
          </p>
        </div>
        <QueryBoundary query={servicesQuery} isEmpty={(d) => d.length === 0} empty={<NoServices />}>
          {(list) => (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {list.map((s) => (
                <ServiceCard key={s.id} service={s} />
              ))}
            </div>
          )}
        </QueryBoundary>
      </section>

      {/* Sección Recursos Digitales y Catálogo */}
      <section className="-mx-4 rounded-3xl border border-brand-200/80 bg-gradient-to-b from-brand-50/70 to-white px-5 py-12 sm:-mx-6 sm:px-8 shadow-sm">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <p className="text-xs font-extrabold uppercase tracking-wider text-brand-700">
            Acervo del conocimiento
          </p>
          <h2 className="font-heading text-3xl font-extrabold text-ink">
            Recursos Bibliográficos
          </h2>
          <p className="mt-2 text-sm text-ink-soft leading-relaxed">
            Accede a fuentes confiables, literatura científica y plataformas suscritas para sustentar tus proyectos académicos.
          </p>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {resourceCards.map((r) => (
            <article
              key={r.name}
              className="group flex flex-col rounded-2xl border border-line/80 border-t-4 border-t-brand-600 bg-white p-6 shadow-sm transition-all duration-300 ease-out hover:-translate-y-2 hover:shadow-xl hover:border-brand-400"
            >
              <span className="grid size-12 place-items-center rounded-xl bg-brand-50 text-brand-700 shadow-xs transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                <Icon name={r.icon} size={22} />
              </span>
              <h3 className="mt-4 font-heading text-lg font-extrabold text-ink group-hover:text-brand-700 transition-colors">
                {r.name}
              </h3>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-brand-700 mt-1">
                {r.tag}
              </p>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-soft">{r.desc}</p>
              {r.koha && !koha.checking && !koha.available && (
                <p className="mt-2 text-xs font-semibold text-amber-900">No disponible temporalmente.</p>
              )}
              {r.href ? (
                <Button
                  href={r.koha ? koha.url : r.href}
                  variant={r.primary ? 'primary' : 'soft'}
                  size="sm"
                  iconRight="external-link"
                  className="mt-5 w-full shadow-xs hover:shadow-md"
                >
                  {r.cta}
                </Button>
              ) : (
                <Button
                  to={r.to!}
                  variant={r.primary ? 'primary' : 'soft'}
                  size="sm"
                  iconRight="arrow-right"
                  className="mt-5 w-full shadow-xs hover:shadow-md"
                >
                  {r.cta}
                </Button>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* Agenda Académica */}
      <section>
        <div className="mb-6 flex items-end justify-between border-b border-brand-100 pb-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-brand-700">
              Agenda académica
            </p>
            <h2 className="font-heading text-3xl font-extrabold text-ink">Próximas actividades</h2>
          </div>
          <Link
            to="/actividades"
            className="group flex items-center gap-1 text-sm font-bold text-brand-700 transition-colors hover:text-brand-900 hover:underline"
          >
            Ver agenda completa
            <span className="transition-transform group-hover:translate-x-1">›</span>
          </Link>
        </div>
        <QueryBoundary query={activitiesQuery}>
          {(all) => (
            <ul className="space-y-3.5">
              {all
                .filter((a) => a.date >= today())
                .slice(0, 3)
                .map((a) => (
                  <li
                    key={a.id}
                    className="group flex flex-wrap items-center gap-5 rounded-2xl border border-line/80 bg-white p-4.5 shadow-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg hover:border-brand-300"
                  >
                    <div className="grid size-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 text-center text-white shadow-md transition-transform duration-300 group-hover:scale-105">
                      <span className="font-heading text-2xl font-extrabold leading-none">{fmt(a.date, 'd')}</span>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-lime">{fmt(a.date, 'MMM yyyy')}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 text-xs font-semibold text-brand-700">
                        <span className="rounded-md bg-brand-50 border border-brand-200/60 px-2 py-0.5 text-brand-800 font-bold">
                          {a.place}
                        </span>
                        <span className="text-ink-soft">{fmtTime(a.time)}</span>
                      </p>
                      <h3 className="font-heading font-bold text-base mt-1 text-ink group-hover:text-brand-700 transition-colors">
                        {a.title}
                      </h3>
                      <p className="text-sm text-ink-soft leading-relaxed mt-0.5">{a.description}</p>
                    </div>
                    <Button to={`/actividades?ver=${a.id}`} variant="outline" size="sm" iconRight="arrow-right">
                      Ver actividad
                    </Button>
                  </li>
                ))}
            </ul>
          )}
        </QueryBoundary>
      </section>

      {/* Asesorías Callout Destacado */}
      <section className="relative overflow-hidden rounded-3xl border-2 border-brand-300/80 bg-gradient-to-r from-brand-50 via-white to-brand-50 p-6 sm:p-8 shadow-md transition-all duration-300 hover:shadow-xl">
        <div className="flex flex-wrap items-center gap-5">
          <span className="grid size-14 place-items-center rounded-2xl bg-brand-600 text-white shadow-md transition-transform hover:scale-105">
            <Icon name="info" size={26} />
          </span>
          <div className="flex-1 min-w-[280px]">
            <h2 className="font-heading text-xl font-extrabold text-ink">
              ¿Necesitas apoyo especializado con tus investigaciones?
            </h2>
            <p className="mt-1 text-sm text-ink-soft leading-relaxed">
              Agenda una sesión personalizada con nuestros bibliotecarios para búsqueda bibliográfica, gestores de referencias y normativas de citación.
            </p>
          </div>
          <Button to="/asesorias" size="lg" icon="headset" className="shadow-md">
            Agendar asesoría
          </Button>
        </div>
      </section>
    </div>
  )
}
