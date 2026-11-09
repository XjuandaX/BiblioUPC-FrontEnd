import { Link } from 'react-router-dom'
import type { ServiceInfo } from '@/types'
import { cn } from '@/utils/misc'
import { Icon } from '@/components/ui/Icon'
import { toneStyles } from '@/components/ui/Card'
import { useAuth } from '@/context/AuthContext'
import { EmptyState } from '@/components/ui/States'

/** Aviso cuando la Biblioteca aún no ha publicado servicios (mismo texto que devuelve el backend). */
export const NoServices = () => (
  <EmptyState
    icon="layout-grid"
    title="No hay servicios activos"
    description="En este momento no hay servicios publicados. Vuelve a consultar más tarde."
  />
)

const footer = 'mt-5 flex items-center justify-between border-t border-line/70 pt-4 text-xs font-bold uppercase tracking-wider'

/** Pie de la tarjeta: acceso al servicio, aviso de inactivo, inicio de sesión o atención presencial (HU-01, CA3). */
function ServiceAccess({ service }: { service: ServiceInfo }) {
  const { user } = useAuth()
  const external = /^https?:/.test(service.to)
  if (service.available === false)
    return (
      <p className={cn(footer, 'text-ink-soft')}>
        Temporalmente no disponible <Icon name="ban" size={16} />
      </p>
    )
  if (!service.to)
    return (
      <p className={cn(footer, 'text-ink-soft')}>
        Atención presencial en la Biblioteca <Icon name="map-pin" size={16} />
      </p>
    )
  if (service.requiresLogin && !user) {
    return (
      <Link
        to="/login"
        state={{ from: external ? '/servicios' : service.to }}
        className={cn(footer, 'group/link text-brand-700 hover:text-brand-900 transition-colors')}
      >
        <span>Inicia sesión para acceder</span>
        <span className="transition-transform duration-200 group-hover/link:translate-x-1">
          <Icon name="lock" size={16} />
        </span>
      </Link>
    )
  }
  return external ? (
    <a
      href={service.to}
      target="_blank"
      rel="noreferrer"
      className={cn(footer, 'group/link text-brand-700 hover:text-brand-900 transition-colors')}
    >
      <span>Ver servicio</span>
      <span className="transition-transform duration-200 group-hover/link:translate-x-1">
        <Icon name="external-link" size={16} />
      </span>
    </a>
  ) : (
    <Link
      to={service.to}
      className={cn(footer, 'group/link text-brand-700 hover:text-brand-900 transition-colors')}
    >
      <span>Ver servicio</span>
      <span className="transition-transform duration-200 group-hover/link:translate-x-1">
        <Icon name="arrow-right" size={16} />
      </span>
    </Link>
  )
}

/** RF01: tarjeta de servicio con descripción, público, forma de solicitud, horario y acceso. */
export function ServiceCard({ service, detailed }: { service: ServiceInfo; detailed?: boolean }) {
  const t = toneStyles[service.tone]
  const details = [
    { label: 'Dirigido a', value: service.audience },
    { label: 'Cómo solicitarlo', value: service.howTo },
    { label: 'Horario', value: service.schedule },
  ].filter((d) => d.value)

  return (
    <article
      className={cn(
        'group relative flex flex-col rounded-2xl border border-line/80 bg-white p-6 shadow-sm',
        'border-t-4 transition-all duration-300 ease-out',
        'hover:-translate-y-2 hover:shadow-xl hover:border-brand-300',
        t.bar,
        service.available === false && 'opacity-60'
      )}
    >
      <span
        className={cn(
          'grid size-12 place-items-center rounded-xl shadow-xs transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3',
          t.bg,
          t.text
        )}
      >
        <Icon name={service.icon} size={24} />
      </span>
      <p className={cn('mt-4 text-[11px] font-extrabold uppercase tracking-wider', t.text)}>
        {service.tag}
      </p>
      <h3 className="mt-1 font-heading text-xl font-extrabold text-ink group-hover:text-brand-700 transition-colors">
        {service.name}
      </h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-soft">{service.description}</p>
      {detailed && details.length > 0 && (
        <dl className="mt-4 space-y-2 border-t border-line/70 pt-4 text-sm">
          {details.map((d) => (
            <div key={d.label}>
              <dt className="inline font-semibold text-ink">{d.label}: </dt>
              <dd className="inline whitespace-pre-line text-ink-soft">{d.value}</dd>
            </div>
          ))}
        </dl>
      )}
      <ServiceAccess service={service} />
    </article>
  )
}
