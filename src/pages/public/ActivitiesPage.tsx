import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { ActivityItem } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardHeading } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { qk, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { fmt, fmtTime, today } from '@/utils/dates'

function DateBadge({ date, muted }: { date: string; muted?: boolean }) {
  return (
    <div className={`grid size-16 shrink-0 place-items-center rounded-xl text-center text-white ${muted ? 'bg-slate-400' : 'bg-brand-700'}`}>
      <span className="text-2xl font-extrabold leading-none">{fmt(date, 'd')}</span>
      <span className="text-[10px] font-bold uppercase">{fmt(date, 'MMM yyyy')}</span>
    </div>
  )
}

/** Tarjeta con los datos organizados de una actividad. */
function ActivityDetail({ a }: { a: ActivityItem }) {
  return (
    <div className="space-y-4">
      <dl className="grid gap-3 sm:grid-cols-3">
        {[
          ['calendar', 'Fecha', fmt(a.date, "EEEE d 'de' MMMM, yyyy")],
          ['clock', 'Hora', fmtTime(a.time)],
          ['map-pin', 'Lugar', a.place],
        ].map(([icon, label, value]) => (
          <div key={label} className="rounded-xl bg-tint p-3">
            <dt className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-ink-soft"><Icon name={icon} size={13} />{label}</dt>
            <dd className="mt-0.5 text-sm font-semibold first-letter:uppercase">{value}</dd>
          </div>
        ))}
      </dl>
      <div>
        <p className="text-[11px] font-bold uppercase text-ink-soft">Descripción</p>
        <p className="mt-1 text-sm text-ink-soft">{a.description}</p>
      </div>
      {a.summary && (
        <div className="rounded-xl bg-brand-50 p-3">
          <p className="text-[11px] font-bold uppercase text-brand-700">Resumen de lo realizado</p>
          <p className="mt-1 text-sm">{a.summary}</p>
        </div>
      )}
    </div>
  )
}

/** Próximas actividades (con detalle en tarjeta) e historial de actividades realizadas. */
export default function ActivitiesPage() {
  const [params, setParams] = useSearchParams()
  const query = useQuery({ queryKey: qk.activities, queryFn: () => services.content.listActivities() })
  const openId = params.get('ver')

  const { upcoming, past } = useMemo(() => {
    const all = query.data ?? []
    return {
      upcoming: all.filter((a) => a.date >= today()),
      past: all.filter((a) => a.date < today()).sort((a, b) => b.date.localeCompare(a.date)),
    }
  }, [query.data])
  const opened = query.data?.find((a) => a.id === openId)
  const open = (id: string) => setParams({ ver: id }, { replace: true })
  const close = () => setParams({}, { replace: true })

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Actividades' }]}
        title="Actividades de la Biblioteca"
        description="Talleres, charlas y encuentros organizados por la Biblioteca. Consulta las próximas actividades y revisa lo que ya se ha realizado."
      />

      <QueryBoundary query={query}>
        {() => (
          <div className="space-y-8">
            <Card>
              <CardHeading icon="calendar-days" title="Próximas actividades" subtitle="Nombre, fecha, hora y lugar" />
              {upcoming.length === 0 ? (
                <EmptyState icon="calendar" title="No hay actividades programadas" description="Cuando se programen nuevas actividades las verás aquí." />
              ) : (
                <ul className="space-y-3">
                  {upcoming.map((a) => (
                    <li key={a.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-line/70 p-4">
                      <DateBadge date={a.date} />
                      <div className="min-w-0 flex-1">
                        <h3 className="font-bold">{a.title}</h3>
                        <p className="mt-0.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft">
                          <span className="inline-flex items-center gap-1"><Icon name="clock" size={14} />{fmtTime(a.time)}</span>
                          <span className="inline-flex items-center gap-1"><Icon name="map-pin" size={14} />{a.place}</span>
                        </p>
                      </div>
                      <Button variant="outline" size="sm" iconRight="arrow-right" onClick={() => open(a.id)}>Ver detalles</Button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <CardHeading icon="clipboard-list" title="Historial de actividades" subtitle="Actividades que ya se realizaron" />
              {past.length === 0 ? (
                <EmptyState icon="clipboard-list" title="Aún no hay historial" />
              ) : (
                <ul className="space-y-3">
                  {past.map((a) => (
                    <li key={a.id} className="flex flex-wrap items-start gap-4 rounded-2xl border border-line/70 bg-canvas p-4">
                      <DateBadge date={a.date} muted />
                      <div className="min-w-0 flex-1">
                        <h3 className="font-bold">{a.title}</h3>
                        <p className="text-xs font-semibold text-ink-soft">{fmtTime(a.time)} · {a.place}</p>
                        {a.summary && <p className="mt-1 text-sm text-ink-soft">{a.summary}</p>}
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => open(a.id)}>Ver detalles</Button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        )}
      </QueryBoundary>

      <Modal open={!!opened} title={opened?.title ?? ''} description={opened && opened.date < today() ? 'Actividad realizada' : 'Próxima actividad'} onClose={close} footer={<Button variant="ghost" onClick={close}>Cerrar</Button>}>
        {opened && <ActivityDetail a={opened} />}
      </Modal>
    </>
  )
}
