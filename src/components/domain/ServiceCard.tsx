import { useKoha } from '@/hooks/useKoha'
import { Link } from 'react-router-dom'
import type { ServiceInfo, Tone } from '@/types'
import { cn } from '@/utils/misc'
import { Icon } from '@/components/ui/Icon'
import { toneStyles } from '@/components/ui/Card'
import { useAuth } from '@/context/AuthContext'
import { EmptyState } from '@/components/ui/States'

/** Aviso cuando la Biblioteca aún no ha publicado servicios (mismo texto que devuelve el backend). */
export const NoServices = () => (
  <EmptyState icon="layout-grid" title="No hay servicios activos" description="En este momento no hay servicios publicados. Vuelve a consultar más tarde." />
)

/** Pie al estilo de las tarjetas del catálogo Koha: franja de color de borde a borde. */
const footer = '-mx-6 -mb-6 mt-5 flex items-center justify-between px-6 py-3.5 text-xs font-bold uppercase tracking-wider transition-colors'

/** Franja del pie con el color de cada servicio (el mismo de su píldora en la barra superior). */
const footerTone: Record<Tone, string> = {
  capacitaciones: 'bg-capacitaciones text-white hover:bg-capacitaciones/90',
  asesorias: 'bg-asesorias text-white hover:bg-asesorias/90',
  espacios: 'bg-espacios text-white hover:bg-espacios/85',
  tablets: 'bg-tablets text-white hover:bg-tablets/90',
  repositorio: 'bg-repositorio text-white hover:bg-repositorio/90',
  prestamo: 'bg-prestamo text-white hover:bg-prestamo/90',
  brand: 'bg-brand-700 text-white hover:bg-brand-800',
}

function KohaAccess() {
  const koha = useKoha()
  return koha.available
    ? <a href={koha.url} target="_blank" rel="noreferrer" className={cn(footer, footerTone.prestamo)}>Consultar catálogo Koha <Icon name="external-link" size={16} /></a>
    : <p className={cn(footer, 'bg-tint text-ink-soft')}>{koha.message || 'Catálogo Koha temporalmente no disponible'}</p>
}

/** Pie de la tarjeta: acceso al servicio, aviso de inactivo, inicio de sesión o atención presencial (HU-01, CA3). */
function ServiceAccess({ service }: { service: ServiceInfo }) {
  const { user } = useAuth()
  const external = /^https?:/.test(service.to)
  const color = footerTone[service.tone]
  if (service.available === false) return <p className={cn(footer, 'bg-tint text-ink-soft')}>Temporalmente no disponible <Icon name="ban" size={16} /></p>
  if (service.requiresLogin && !user) {
    return (
      <Link to="/login" state={{ from: external ? '/servicios' : service.to }} className={cn(footer, color)}>
        Inicia sesión para acceder <Icon name="lock" size={16} />
      </Link>
    )
  }
  if (service.id === 'prestamo' && !service.to) return <KohaAccess />
  if (!service.to) return <p className={cn(footer, 'bg-tint text-ink-soft')}>Atención presencial en la Biblioteca <Icon name="map-pin" size={16} /></p>
  return external ? (
    <a href={service.to} target="_blank" rel="noreferrer" className={cn(footer, color)}>
      Ver servicio <Icon name="external-link" size={16} />
    </a>
  ) : (
    <Link to={service.to} className={cn(footer, color)}>
      Ver servicio <Icon name="arrow-right" size={16} />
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
    <article className={cn('flex flex-col overflow-hidden rounded-2xl border border-line/70 bg-white p-6 shadow-[0_1px_2px_rgba(19,27,46,0.04)] transition-shadow hover:shadow-lg', service.available === false && 'opacity-60')}>
      <span className={cn('grid size-11 place-items-center rounded-xl', t.bg, t.text)}><Icon name={service.icon} size={22} /></span>
      <p className={cn('mt-4 text-[11px] font-bold uppercase tracking-wider', t.text)}>{service.tag}</p>
      <h3 className="mt-1 text-xl font-extrabold">{service.name}</h3>
      <p className="mt-2 flex-1 text-sm text-ink-soft">{service.description}</p>
      {detailed && details.length > 0 && (
        <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
          {details.map((d) => (
            <div key={d.label}><dt className="inline font-semibold">{d.label}: </dt><dd className="inline whitespace-pre-line text-ink-soft">{d.value}</dd></div>
          ))}
        </dl>
      )}
      <ServiceAccess service={service} />
    </article>
  )
}
