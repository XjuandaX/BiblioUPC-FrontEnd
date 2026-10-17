import { Link } from 'react-router-dom'
import type { ServiceInfo } from '@/types'
import { cn } from '@/utils/misc'
import { Icon } from '@/components/ui/Icon'
import { toneStyles } from '@/components/ui/Card'

/** RF01: tarjeta de servicio con descripción, público, forma de solicitud, horario y acceso. */
export function ServiceCard({ service, detailed }: { service: ServiceInfo; detailed?: boolean }) {
  const t = toneStyles[service.tone]
  return (
    <article className="flex flex-col rounded-2xl border border-line/70 bg-white p-6 shadow-[0_1px_2px_rgba(18,24,43,0.04)] transition-shadow hover:shadow-lg">
      <span className={cn('grid size-11 place-items-center rounded-xl', t.bg, t.text)}><Icon name={service.icon} size={22} /></span>
      <p className={cn('mt-4 text-[11px] font-bold uppercase tracking-wider', t.text)}>{service.tag}</p>
      <h3 className="mt-1 text-xl font-extrabold">{service.name}</h3>
      <p className="mt-2 flex-1 text-sm text-ink-soft">{service.description}</p>
      {detailed && (
        <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
          <div><dt className="inline font-semibold">Dirigido a: </dt><dd className="inline text-ink-soft">{service.audience}</dd></div>
          <div><dt className="inline font-semibold">Cómo solicitarlo: </dt><dd className="inline text-ink-soft">{service.howTo}</dd></div>
          <div><dt className="inline font-semibold">Horario: </dt><dd className="inline text-ink-soft">{service.schedule}</dd></div>
        </dl>
      )}
      {/^https?:/.test(service.to) ? (
        <a href={service.to} className="mt-5 flex items-center justify-between border-t border-line pt-4 text-xs font-bold uppercase tracking-wider text-brand-700 hover:text-brand-900">
          Ver servicio <Icon name="external-link" size={16} />
        </a>
      ) : (
        <Link to={service.to} className="mt-5 flex items-center justify-between border-t border-line pt-4 text-xs font-bold uppercase tracking-wider text-brand-700 hover:text-brand-900">
          Ver servicio <Icon name="arrow-right" size={16} />
        </Link>
      )}
    </article>
  )
}
