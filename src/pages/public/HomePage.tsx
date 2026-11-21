import { Link } from 'react-router-dom'
import { QueryBoundary } from '@/components/ui/States'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { NoServices, ServiceCard } from '@/components/domain/ServiceCard'
import { LogoMark } from '@/components/layout/Logo'
import { externalLinks } from '@/config/externalLinks'
import { qk, useQuery } from '@/hooks/useData'
import { useKoha } from '@/hooks/useKoha'
import { services } from '@/services'
import { fmt, fmtTime, today } from '@/utils/dates'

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
      {/* Cabezote institucional, como el del catálogo Koha: banda verde, cubo de la UPC y nombre de la Universidad. */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-900 via-brand-800 to-brand-700 text-white">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-lime/20 blur-3xl" />
        <div className="relative grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <div className="flex items-center gap-4">
              <span className="grid size-16 shrink-0 place-items-center rounded-xl bg-white p-2 shadow-sm"><LogoMark className="size-12" /></span>
              <p className="border-l border-white/40 pl-4 leading-tight">
                <span className="block text-sm text-brand-100">Biblioteca · Servicios y recursos</span>
                <span className="block font-display text-lg font-bold">Universidad Popular del Cesar</span>
              </p>
            </div>
            <h1 className="mt-6 text-balance text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              Tu biblioteca, <span className="text-lime">más cerca de ti</span>
            </h1>
            <p className="mt-4 max-w-xl text-lg text-brand-50">
              Encuentra servicios, recursos y espacios para aprender, investigar y desarrollar tus proyectos con el respaldo de la excelencia académica de la UPC.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button href="#servicios" variant="outline" iconRight="chevron-down" className="!border-white">Explorar servicios</Button>
              <Button to="/recursos" variant="ghost" icon="library" className="border border-white/70 !text-white hover:!bg-white/10">Ver recursos</Button>
            </div>
          </div>
          <img
            src="/hero.jpg"
            alt="Campus de la Universidad Popular del Cesar con el letrero Yo amo UPC"
            className="hidden aspect-[4/3] w-full rounded-xl border-4 border-white/90 object-cover shadow-xl lg:block"
          />
        </div>
      </section>

      {/* Banda oscura del catálogo Koha. */}
      <section className="overflow-hidden rounded-2xl border-l-8 border-lime bg-brand-950 p-8 text-white sm:p-10">
        <span className="rounded-md bg-lime px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-950">Novedad BiblioUPC</span>
        <h2 className="mt-4 max-w-2xl text-2xl font-extrabold sm:text-3xl">Porque tú lo pediste, tenemos nuevos recursos en la Biblioteca</h2>
        <p className="mt-2 max-w-2xl text-brand-100">Encuentra contenidos en múltiples temas con acceso libre para estudiantes y docentes.</p>
        <Button to="/recursos" variant="accent" className="mt-6 !bg-lime !text-brand-950 hover:!bg-white" iconRight="arrow-right">¡Accede aquí!</Button>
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
            <article key={r.name} className="flex flex-col rounded-2xl border border-line/70 border-b-4 border-b-brand-500 bg-white p-5">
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
        <Button to="/asesorias" icon="headset">Solicitar asesoría</Button>
      </section>
    </div>
  )
}
