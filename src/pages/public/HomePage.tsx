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
const modes: { key: SearchMode; label: string }[] = [
  { key: 'general', label: 'Búsqueda general' },
  { key: 'bases', label: 'Bases de datos' },
  { key: 'catalogo', label: 'Catálogo bibliográfico' },
  { key: 'repositorio', label: 'Repositorio digital' },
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
    <form onSubmit={submit} className="rounded-2xl border border-line/70 bg-white p-4 shadow-sm" role="search">
      <div className="mb-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Dónde buscar">
        {modes.map((m) => (
          <button key={m.key} type="button" role="radio" aria-checked={mode === m.key} onClick={() => setMode(m.key)} className={cn('rounded-full px-3 py-1 text-xs font-bold', mode === m.key ? 'bg-brand-700 text-white' : 'text-ink-soft hover:bg-tint')}>
            {m.label}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <label className="flex flex-1 items-center gap-2 rounded-xl bg-tint px-3">
          <Icon name="search" className="text-ink-soft" />
          <span className="sr-only">Buscar</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca libros, artículos, tesis, revistas académicas…" className="h-11 w-full bg-transparent text-sm focus:outline-none" />
        </label>
        <Button type="submit">Buscar</Button>
      </div>
      <p className="mt-2 text-xs text-ink-soft">
        {mode === 'catalogo' ? (koha.available ? 'Serás dirigido al catálogo Koha (OPAC) de la Universidad.' : koha.message ?? 'El catálogo en línea (OPAC) no está disponible temporalmente.') : mode === 'repositorio' ? 'Serás dirigido al repositorio institucional.' : 'Consejo: puedes buscar por autor, título, ISBN o palabra clave.'}
      </p>
    </form>
  )
}

const resourceCards = [
  { name: 'Catálogo bibliográfico', tag: 'Catálogo Koha OPAC', desc: 'Consulta el material bibliográfico de la Biblioteca: libros físicos, revistas y más.', cta: 'Consultar catálogo', href: externalLinks.koha, koha: true, icon: 'search', primary: true },
  { name: 'Repositorio institucional', tag: 'Producción académica', desc: 'Accede a trabajos de grado y documentos académicos depositados en el repositorio.', cta: 'Acceder al repositorio', href: externalLinks.repository, icon: 'library', primary: false },
  { name: 'Bases de datos académicas', tag: 'Recursos suscritos', desc: 'Accede a las bases de datos académicas suscritas por la Universidad.', cta: 'Consultar bases de datos', to: '/recursos', icon: 'database', primary: true },
  { name: 'Guías y recursos de apoyo', tag: 'Instructivos & normas', desc: 'Busca recursos de apoyo para tus actividades académicas.', cta: 'Ver recursos', to: '/recursos', icon: 'book-open', primary: false },
]

export default function HomePage() {
  const servicesQuery = useQuery({ queryKey: qk.services, queryFn: () => services.content.listServices() })
  const published = useQuery({ queryKey: qk.published, queryFn: () => services.content.listPublished() })
  const avisos = published.data?.filter((c) => c.type === 'Aviso') ?? []
  const activitiesQuery = useQuery({ queryKey: qk.activities, queryFn: () => services.content.listActivities() })
  const koha = useKoha()

  return (
    <div className="space-y-14">
      {avisos.length > 0 && (
        <ul aria-label="Avisos" className="-mt-2 space-y-2">
          {avisos.map((a) => (
            <li key={a.id} className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <Icon name="alert-triangle" size={18} className="mt-0.5 shrink-0" />
              <span><strong>{a.title}.</strong> {a.body}</span>
            </li>
          ))}
        </ul>
      )}
      <section className="grid items-center gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Tu biblioteca, <span className="text-brand-600">más cerca de ti</span>
          </h1>
          <p className="mt-4 max-w-xl text-lg text-ink-soft">
            Encuentra servicios, recursos y espacios para aprender, investigar y desarrollar tus proyectos con el respaldo de la excelencia académica de la UPC.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button href="#servicios" iconRight="chevron-down">Explorar servicios</Button>
            <Button to="/recursos" variant="outline" icon="library">Ver recursos</Button>
          </div>
          <div className="mt-8"><HeroSearch /></div>
        </div>
        <img
          src="/hero.jpg"
          alt="Campus de la Universidad Popular del Cesar con el letrero Yo amo UPC"
          className="hidden aspect-[4/3] w-full rounded-2xl object-cover shadow-lg lg:block"
        />
      </section>

      <section className="overflow-hidden rounded-2xl bg-gradient-to-r from-brand-800 to-brand-600 p-8 text-white sm:p-10">
        <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider">Novedad BiblioUPC</span>
        <h2 className="mt-4 max-w-2xl text-2xl font-extrabold sm:text-3xl">Porque tú lo pediste, tenemos nuevos recursos en la Biblioteca</h2>
        <p className="mt-2 max-w-2xl text-brand-100">Encuentra contenidos en múltiples temas con acceso libre para estudiantes y docentes.</p>
        <Button to="/recursos" variant="accent" className="mt-6 !bg-lime !text-ink" iconRight="arrow-right">¡Accede aquí!</Button>
      </section>

      <section id="servicios" className="scroll-mt-32">
        <p className="text-xs font-bold uppercase tracking-wider text-brand-700">Atención integral</p>
        <h2 className="text-3xl font-extrabold">Servicios</h2>
        <p className="mb-6 mt-1 text-ink-soft">Encuentra el servicio que necesitas y conoce cómo solicitarlo de forma ágil desde cualquier dispositivo.</p>
        <QueryBoundary query={servicesQuery} isEmpty={(d) => d.length === 0} empty={<NoServices />}>
          {(list) => (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {list.map((s) => <ServiceCard key={s.id} service={s} />)}
            </div>
          )}
        </QueryBoundary>
      </section>

      <section className="-mx-4 bg-brand-50/60 px-4 py-12 sm:-mx-6 sm:px-6 sm:rounded-3xl">
        <div className="mx-auto mb-8 max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-brand-700">Acervo del conocimiento</p>
          <h2 className="text-3xl font-extrabold">Recursos</h2>
          <p className="mt-1 text-ink-soft">Accede al conocimiento y material disponible física y digitalmente para sustentar tus investigaciones.</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {resourceCards.map((r) => (
            <article key={r.name} className="flex flex-col rounded-2xl border border-line/70 bg-white p-5">
              <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-700"><Icon name={r.icon} /></span>
              <h3 className="mt-4 text-lg font-extrabold">{r.name}</h3>
              <p className="text-[11px] font-bold uppercase tracking-wider text-brand-700">{r.tag}</p>
              <p className="mt-2 flex-1 text-sm text-ink-soft">{r.desc}</p>
              {r.koha && !koha.checking && !koha.available && <p className="mt-2 text-xs font-semibold text-amber-900">No disponible temporalmente.</p>}
              {r.href ? (
                <Button href={r.koha ? koha.url : r.href} variant={r.primary ? 'primary' : 'soft'} size="sm" iconRight="external-link" className="mt-4">{r.cta}</Button>
              ) : (
                <Button to={r.to!} variant={r.primary ? 'primary' : 'soft'} size="sm" iconRight="arrow-right" className="mt-4">{r.cta}</Button>
              )}
            </article>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-5 flex items-end justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand-700">Agenda académica</p>
            <h2 className="text-3xl font-extrabold">Próximas actividades</h2>
          </div>
          <Link to="/actividades" className="text-sm font-bold text-brand-700 hover:underline">Ver agenda completa ›</Link>
        </div>
        <QueryBoundary query={activitiesQuery}>
          {(all) => (
            <ul className="space-y-3">
              {all.filter((a) => a.date >= today()).slice(0, 3).map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-line/70 bg-white p-4">
                  <div className="grid size-16 shrink-0 place-items-center rounded-xl bg-brand-700 text-center text-white">
                    <span className="text-2xl font-extrabold leading-none">{fmt(a.date, 'd')}</span>
                    <span className="text-[10px] font-bold uppercase">{fmt(a.date, 'MMM yyyy')}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap gap-2 text-xs font-semibold text-brand-700">
                      <span className="rounded bg-brand-50 px-2 py-0.5">{a.place}</span>
                      <span className="text-ink-soft">{fmtTime(a.time)}</span>
                    </p>
                    <h3 className="font-bold">{a.title}</h3>
                    <p className="text-sm text-ink-soft">{a.description}</p>
                  </div>
                  <Button to={`/actividades?ver=${a.id}`} variant="outline" size="sm" iconRight="arrow-right">Ver actividad</Button>
                </li>
              ))}
            </ul>
          )}
        </QueryBoundary>
      </section>

      <section className="flex flex-wrap items-center gap-4 rounded-2xl border border-brand-200 bg-brand-50 p-6">
        <span className="grid size-12 place-items-center rounded-full bg-brand-700 text-white"><Icon name="info" size={22} /></span>
        <div className="flex-1">
          <h2 className="text-lg font-extrabold">¿Necesitas ayuda rápida con tus consultas?</h2>
          <p className="text-sm text-ink-soft">Agenda una asesoría con el equipo de la Biblioteca y resuelve tus dudas de forma personalizada.</p>
        </div>
        <Button to="/asesorias" icon="headset">Agendar asesoría</Button>
      </section>
    </div>
  )
}
