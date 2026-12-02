import { useEffect, useState } from 'react'
import { QueryBoundary } from '@/components/ui/States'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { NoServices, ServiceCard } from '@/components/domain/ServiceCard'
import { LogoMark } from '@/components/layout/Logo'
import { externalLinks } from '@/config/externalLinks'
import { qk, useQuery } from '@/hooks/useData'
import { useKoha } from '@/hooks/useKoha'
import { services } from '@/services'
import { cn } from '@/utils/misc'
import upecitoSenala from '@/assets/upecito-senala.webp'

const resourceCards = [
  { name: 'Catálogo bibliográfico', tag: 'Catálogo Koha OPAC', desc: 'Consulta el material bibliográfico de la Biblioteca: libros físicos, revistas y más.', cta: 'Consultar catálogo', href: externalLinks.koha, koha: true, icon: 'search', primary: true },
  { name: 'Repositorio institucional', tag: 'Producción académica', desc: 'Accede a trabajos de grado y documentos académicos depositados en el repositorio.', cta: 'Acceder al repositorio', href: externalLinks.repository, icon: 'library', primary: false },
  { name: 'Universidad Popular del Cesar', tag: 'Sitio oficial', desc: 'Noticias, programas académicos, admisiones y dependencias de la Universidad.', cta: 'Ir al sitio', href: externalLinks.university, icon: 'globe', primary: true },
  { name: 'Vortal académico', tag: 'Trámites académicos', desc: 'Consulta tus notas, tu horario y tu matrícula con tu usuario institucional.', cta: 'Ingresar al Vortal', href: externalLinks.vortal, icon: 'graduation-cap', primary: false },
]

/**
 * Distintivo de Android de la tarjeta de la app: si existe `public/android-head.svg` (el logotipo oficial, que la
 * Biblioteca descarga de los recursos de marca de Android), se muestra; si no, un ícono de celular.
 */
function AndroidMark() {
  const [failed, setFailed] = useState(false)
  return failed
    ? <Icon name="smartphone" size={26} className="text-brand-700" />
    : <img src="/android-head.svg" alt="Android" className="w-8" onError={() => setFailed(true)} />
}

/** Imágenes de la portada: rotan con un fundido y cada una hace un acercamiento lento (3 s). */
const defaultSlides = [
  { src: '/hero.jpg', alt: 'Campus de la Universidad Popular del Cesar con el letrero Yo amo UPC', position: 'center' },
  { src: '/hero-biblioteca.jpg', alt: 'Sala de lectura de la Biblioteca con estudiantes en las mesas y estanterías al fondo', position: 'center 62%' },
  { src: '/hero-libros.jpg', alt: 'Pila de libros con un libro abierto encima', position: 'center' },
]
const SLIDE_MS = 5000

/** Imagen derecha de la portada: el verde de la banda se funde con la foto, que conserva sus colores. */
function HeroImages() {
  // Las fotos que publica la Biblioteca en «Fotos de Inicio»; sin ninguna publicada, las imágenes institucionales.
  const photos = useQuery({ queryKey: ['homePhotos', 'public'], queryFn: () => services.content.listHomePhotos(), staleTime: 5 * 60_000 })
  const [broken, setBroken] = useState<string[]>([])
  const uploaded = (photos.data ?? []).filter((p) => !broken.includes(p.image))
  const heroSlides = uploaded.length ? uploaded.map((p) => ({ src: p.image, alt: p.description, position: 'center' })) : defaultSlides
  const [current, setCurrent] = useState(0)
  const [prev, setPrev] = useState<number | null>(null)
  const go = (i: number) => { setPrev(current); setCurrent(i) }

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = window.setTimeout(() => { setPrev(current); setCurrent((current + 1) % heroSlides.length) }, SLIDE_MS)
    return () => window.clearTimeout(id)
  }, [current, heroSlides.length])
  // Si cambia la cantidad de fotos, se vuelve a la primera.
  useEffect(() => { setCurrent(0); setPrev(null) }, [heroSlides.length])

  return (
    <div className="absolute inset-y-0 right-0 hidden w-[55%] overflow-hidden lg:block">
      {heroSlides.map((sl, i) => (
        <img
          key={sl.src}
          src={sl.src}
          alt={i === current ? sl.alt : ''}
          aria-hidden={i !== current}
          style={{ objectPosition: sl.position }}
          onError={() => setBroken((b) => (b.includes(sl.src) ? b : [...b, sl.src]))}
          className={cn(
            'absolute inset-0 size-full object-cover transition-opacity duration-1000 ease-in-out',
            i === current ? 'opacity-100' : 'opacity-0',
            // La que sale conserva el acercamiento mientras se desvanece; la que entra lo empieza de nuevo.
            (i === current || i === prev) && 'motion-safe:animate-hero-zoom',
          )}
        />
      ))}
      {/* Degradado: verde sólido en el borde izquierdo que se desvanece; el resto de la foto queda con su color. */}
      <div aria-hidden className="absolute inset-y-0 left-0 w-2/5 bg-gradient-to-r from-brand-900 via-brand-900/60 to-transparent" />
      <div className="absolute bottom-4 right-4 flex gap-2" role="group" aria-label="Imágenes de la portada">
        {heroSlides.map((sl, i) => (
          <button
            key={sl.src}
            type="button"
            aria-label={`Ver imagen ${i + 1} de ${heroSlides.length}`}
            aria-current={i === current}
            onClick={() => go(i)}
            className={cn('h-2.5 rounded-full shadow transition-all', i === current ? 'w-7 bg-lime' : 'w-2.5 bg-white/80 hover:bg-white')}
          />
        ))}
      </div>
    </div>
  )
}

export default function HomePage() {
  const servicesQuery = useQuery({ queryKey: qk.services, queryFn: () => services.content.listServices() })
  const published = useQuery({ queryKey: qk.published, queryFn: () => services.content.listPublished() })
  const avisos = published.data?.filter((c) => c.type === 'Aviso') ?? []
  const koha = useKoha()

  return (
    <div className="space-y-14">
      <div>
        {/* Portada institucional de borde a borde: banda verde con el cubo de la UPC y, a la derecha, las fotos de la Biblioteca. */}
        <section className="relative -mt-8 mx-[calc(50%-50vw)] overflow-hidden bg-gradient-to-r from-brand-900 via-brand-900 to-brand-800 text-white">
          <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 size-80 rounded-full bg-lime/20 blur-3xl" />
          <HeroImages />
          <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
            <div className="max-w-xl lg:max-w-[46%]">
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
          </div>
        </section>
        {avisos.length > 0 && (
          <ul aria-label="Avisos" className="mt-6 space-y-2">
            {avisos.map((a) => (
              <li key={a.id} className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                <Icon name="alert-triangle" size={18} className="mt-0.5 shrink-0" />
                <span><strong>{a.title}.</strong> {a.body}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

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
            <div className="centered-card-list [--card-gap:1.25rem] lg:[--card-columns:4]">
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
              {r.koha && !koha.checking && !koha.available && <p className="mt-2 text-xs font-semibold text-amber-900">El servidor no pudo verificar el catálogo.</p>}
              <Button href={r.koha ? koha.url : r.href} variant={r.primary ? 'primary' : 'soft'} size="sm" iconRight="external-link" className="mt-4">{r.cta}</Button>
            </article>
          ))}
        </div>
      </section>

      {/*
        Aplicación móvil: una línea a 75° separa la zona verde (información) de la blanca (QR). Upecito, abajo a la
        derecha del código, lo señala. En el celular las zonas se apilan.
      */}
      <section aria-labelledby="app-android" className="relative overflow-hidden rounded-2xl border border-line/70 bg-white shadow-[0_1px_2px_rgba(19,27,46,0.04)]">
        <div aria-hidden className="absolute inset-0 hidden md:block">
          {/* Franja lima a lo largo de la diagonal y, encima, la zona verde. El borde avanza 7rem en ~26rem de alto: unos 75°. */}
          <div className="absolute inset-y-0 left-0 w-[calc(58%+0.5rem)] bg-lime [clip-path:polygon(0_0,100%_0,calc(100%-7rem)_100%,0_100%)]" />
          <div className="absolute inset-y-0 left-0 w-[58%] bg-gradient-to-br from-brand-900 via-brand-900 to-brand-800 [clip-path:polygon(0_0,100%_0,calc(100%-7rem)_100%,0_100%)]" />
        </div>
        <div className="relative grid md:min-h-[26rem] md:grid-cols-[1.25fr_1fr]">
          <div className="bg-gradient-to-br from-brand-900 via-brand-900 to-brand-800 p-6 text-white sm:p-10 md:bg-none md:py-12 md:pr-28">
            <div className="flex items-center gap-3">
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-white shadow-sm"><AndroidMark /></span>
              <p className="text-xs font-bold uppercase tracking-wider text-lime">Aplicación móvil · Android</p>
            </div>
            <h2 id="app-android" className="mt-4 text-3xl font-extrabold">Descarga BiblioUPC para Android</h2>
            <p className="mt-2 max-w-xl text-brand-50">Lleva los servicios de la Biblioteca en tu celular. Escanea el código QR con la cámara de tu teléfono Android para descargar el aplicativo.</p>
            <ol className="mt-5 space-y-2.5 text-sm text-brand-50">
              {['Abre la cámara o el lector de QR de tu celular Android.', 'Escanea el código y abre el enlace de descarga.', 'Instala BiblioUPC e inicia sesión con tu correo institucional.'].map((step, i) => (
                <li key={step} className="flex items-center gap-3">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-lime text-xs font-bold text-brand-950">{i + 1}</span>{step}
                </li>
              ))}
            </ol>
            <Button href={externalLinks.androidApp} variant="accent" icon="smartphone" iconRight="external-link" className="mt-6 !bg-lime !text-brand-950 hover:!bg-white">¿Estás en el celular? Descárgala aquí</Button>
          </div>
          <div className="relative flex items-center justify-center pb-24 pl-6 pr-28 pt-8 md:pb-24 md:pl-0 md:pr-32 md:pt-10">
            <figure className="relative text-center">
              <p className="mb-3 text-2xl font-extrabold text-brand-800">¡Escanea aquí!</p>
              <img src="/qr-app-android.png" alt="Código QR para descargar el aplicativo Android de BiblioUPC" width={208} height={208} className="size-52 rounded-2xl border-2 border-brand-700 bg-white p-2.5 shadow-md" />
              <figcaption className="mt-2 text-xs font-bold uppercase tracking-wider text-ink-soft">Con la cámara de tu Android</figcaption>
              {/* Upecito abajo a la derecha del QR, señalándolo. */}
              <img src={upecitoSenala} alt="" aria-hidden draggable={false} className="pointer-events-none absolute -bottom-20 -right-[8rem] w-32 select-none" />
            </figure>
          </div>
        </div>
      </section>
    </div>
  )
}
