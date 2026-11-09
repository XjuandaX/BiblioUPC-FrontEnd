import { Link } from 'react-router-dom'
import { LogoFull } from './Logo'
import { externalLinks } from '@/config/externalLinks'

const columns = [
  {
    title: 'Servicios de Biblioteca',
    links: [
      { label: 'Capacitaciones en competencias', to: '/capacitaciones' },
      { label: 'Asesorías especializadas', to: '/asesorias' },
      { label: 'Reserva de espacios de estudio', to: '/espacios' },
      { label: 'Préstamo de tablets', to: '/tablets' },
    ],
  },
  {
    title: 'Recursos Digitales',
    links: [
      { label: 'Catálogo en línea (OPAC Koha)', href: externalLinks.koha },
      { label: 'Repositorio institucional digital', href: externalLinks.repository },
      { label: 'Guía de autoarchivo académico', to: '/autoarchivo' },
      { label: 'Bases de datos y revistas', to: '/recursos' },
    ],
  },
  {
    title: 'Atención y Contacto',
    links: [
      { label: 'Catálogo de servicios', to: '/servicios' },
      { label: 'Mi cuenta BiblioUPC', to: '/mi-espacio' },
      { label: 'Preguntas frecuentes', to: '/servicios' },
    ],
  },
]

export function Footer() {
  return (
    <footer className="mt-20 border-t border-brand-800 bg-brand-950 text-brand-100 shadow-2xl relative overflow-hidden">
      {/* Franja superior institucional con los colores de la bandera y escudo UPC */}
      <div className="h-1.5 w-full bg-gradient-to-r from-brand-600 via-lime to-yellow-400" />

      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
        <div>
          {/* Logosímbolo oficial en contenedor blanco para asegurar contraste óptimo (Pág. 21 y 24 del Manual) */}
          <div className="flex items-center gap-3.5">
            <span className="rounded-xl bg-white p-2.5 shadow-md transition-transform duration-200 hover:scale-105">
              <LogoFull className="h-9 w-auto" />
            </span>
            <div className="flex flex-col border-l-2 border-brand-600 pl-3 leading-tight">
              <span className="font-heading text-xl font-extrabold tracking-tight text-white">
                Biblio<span className="text-lime">UPC</span>
              </span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-brand-300">
                Sistema de Bibliotecas
              </span>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-brand-200">
            Portal institucional de servicios bibliográficos, recursos de investigación y espacios de estudio de la Universidad Popular del Cesar.
          </p>
          <div className="mt-5 space-y-1.5 text-xs text-brand-200/90 border-t border-white/10 pt-4">
            <p className="font-bold text-white flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-lime" /> Campus Balneario Hurtado · Vía a Patillal
            </p>
            <p className="pl-3 text-brand-300">Campus Sabanas · Valledupar, Cesar · Colombia</p>
            <p className="pl-3 font-semibold text-lime">Educación y Futuro</p>
          </div>
        </div>

        {columns.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h2 className="mb-4 font-heading text-sm font-extrabold uppercase tracking-wider text-lime flex items-center gap-2">
              <span className="h-3 w-1 bg-brand-500 rounded-full" />
              {c.title}
            </h2>
            <ul className="space-y-3 text-sm">
              {c.links.map((l) => (
                <li key={l.label}>
                  {'to' in l ? (
                    <Link
                      to={l.to!}
                      className="inline-block text-brand-200 transition-all duration-200 ease-out hover:text-white hover:translate-x-1.5 hover:underline"
                    >
                      {l.label}
                    </Link>
                  ) : (
                    <a
                      href={l.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block text-brand-200 transition-all duration-200 ease-out hover:text-white hover:translate-x-1.5 hover:underline"
                    >
                      {l.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="border-t border-white/10 bg-black/30 px-4 py-5 text-center text-xs text-brand-200/80">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 sm:flex-row sm:px-6">
          <span>
            © {new Date().getFullYear()} Universidad Popular del Cesar · Sistema Institucional de Bibliotecas.
          </span>
          <span className="text-brand-300/80 font-medium">
            Manual de Identidad Institucional UPC 2024
          </span>
        </div>
      </div>
    </footer>
  )
}
