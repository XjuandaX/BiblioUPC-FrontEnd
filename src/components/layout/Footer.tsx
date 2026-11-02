import { Link } from 'react-router-dom'
import { LogoFull } from './Logo'
import { externalLinks } from '@/config/externalLinks'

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
      { label: 'Búsqueda de recursos', to: '/recursos' },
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
      <div className="border-t border-white/10 px-4 py-5 text-center text-xs text-brand-200/80">
        © {new Date().getFullYear()} BiblioUPC – Universidad Popular del Cesar. Prototipo de interfaz con datos de demostración.
      </div>
    </footer>
  )
}
