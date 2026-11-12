import { Link } from 'react-router-dom'
import { LogoFull } from './Logo'
import { externalLinks, socialLinks, type SocialNetwork } from '@/config/externalLinks'

const columns = [
  {
    title: 'Servicios',
    links: [
      { label: 'Capacitaciones', to: '/capacitaciones' },
      { label: 'Asesorías especializadas', to: '/asesorias' },
      { label: 'Reserva de espacios', to: '/espacios' },
      { label: 'Préstamo de tablets', to: '/tablets' },
    ],
  },
  {
    title: 'Recursos digitales',
    links: [
      { label: 'Catálogo en línea (OPAC)', href: externalLinks.koha },
      { label: 'Repositorio institucional', href: externalLinks.repository },
      { label: 'Guía de autoarchivo', to: '/autoarchivo' },
      { label: 'Bases de datos y recursos', to: '/recursos' },
    ],
  },
  {
    title: 'Atención al usuario',
    links: [
      { label: 'Servicios de la Biblioteca', to: '/servicios' },
      { label: 'Mi cuenta', to: '/mi-espacio' },
    ],
  },
]

/** Iconos de las redes (trazos propios, en el color del texto). */
function SocialIcon({ network }: { network: SocialNetwork }) {
  const common = { width: 20, height: 20, viewBox: '0 0 24 24', 'aria-hidden': true } as const
  if (network === 'facebook') {
    return (
      <svg {...common} fill="currentColor">
        <path d="M13.5 21.5v-8h2.7l.4-3.2h-3.1V8.3c0-.9.3-1.5 1.6-1.5h1.7V4a22 22 0 0 0-2.5-.1c-2.4 0-4.1 1.5-4.1 4.2v2.3H7.5v3.2h2.7v8h3.3Z" />
      </svg>
    )
  }
  if (network === 'instagram') {
    return (
      <svg {...common} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
      </svg>
    )
  }
  return (
    <svg {...common} fill="currentColor">
      <path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8ZM10 15V9l5.2 3L10 15Z" />
    </svg>
  )
}

/** Enlaces a las redes oficiales de la Universidad: cada icono abre la red en una pestaña nueva. */
export function SocialLinks({ className }: { className?: string }) {
  return (
    <ul className={className ?? 'flex gap-2.5'} aria-label="Redes sociales de la Universidad Popular del Cesar">
      {socialLinks.map((s) => (
        <li key={s.id}>
          <a
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${s.label} de la Universidad Popular del Cesar (se abre en una pestaña nueva)`}
            title={s.label}
            className="grid size-10 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/15 transition hover:-translate-y-0.5 hover:bg-lime hover:text-brand-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
          >
            <SocialIcon network={s.id} />
          </a>
        </li>
      ))}
    </ul>
  )
}

export function Footer() {
  return (
    <footer className="mt-16 bg-brand-950 text-brand-100">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div>
          <div className="flex items-center gap-3 text-xl font-extrabold text-white"><span className="rounded-xl bg-white px-3 py-2"><LogoFull className="h-9" /></span> BiblioUPC</div>
          <p className="mt-4 text-sm text-brand-200">
            Un solo lugar para acceder a los servicios de la Biblioteca de la Universidad Popular del Cesar.
          </p>
          <p className="mt-4 text-xs text-brand-200/70">Datos de contacto: por definir con la Biblioteca.</p>
          <div className="mt-5">
            <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-brand-200">Síguenos</p>
            <SocialLinks />
          </div>
        </div>
        {columns.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h2 className="mb-3 text-sm font-bold text-lime">{c.title}</h2>
            <ul className="space-y-2 text-sm">
              {c.links.map((l) => (
                <li key={l.label}>
                  {'to' in l ? (
                    <Link to={l.to!} className="hover:text-white hover:underline">{l.label}</Link>
                  ) : (
                    <a href={l.href} className="hover:text-white hover:underline">{l.label}</a>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-white/10 px-4 py-5 text-center text-sm text-brand-200/90">
        <p className="font-bold text-white">Universidad Popular del Cesar</p>
        <p className="mt-1 text-xs text-brand-200">© 2026</p>
      </div>
    </footer>
  )
}
