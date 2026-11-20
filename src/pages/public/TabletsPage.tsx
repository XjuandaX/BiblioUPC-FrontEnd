import type { Tablet } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardHeading } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { QueryBoundary } from '@/components/ui/States'
import { qk, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { useAuth } from '@/context/AuthContext'
import { fmtTime, today } from '@/utils/dates'

/** Duración con la que se consulta la disponibilidad (la recomendada al pedir una tablet). */
const DEFAULT_HOURS = 3

/** Personal de tablets: resumen del inventario (`tablets/manage/`, solo para el personal). */
function InventorySummary() {
  const query = useQuery({ queryKey: qk.tablets, queryFn: () => services.tablets.list() })
  return (
    <>
      <CardHeading icon="tablet" title="Disponibilidad actual" subtitle="Resumen del inventario" />
      <QueryBoundary query={query}>
        {(list: Tablet[]) => {
          const count = (s: string) => list.filter((t) => t.status === s).length
          return (
            <ul className="grid grid-cols-3 gap-3 text-center">
              <li className="rounded-xl bg-emerald-50 p-4"><p className="text-3xl font-extrabold text-brand-700">{count('Disponible')}</p><p className="text-xs font-semibold text-ink-soft">Disponibles</p></li>
              <li className="rounded-xl bg-sky-50 p-4"><p className="text-3xl font-extrabold text-sky-700">{count('Prestada')}</p><p className="text-xs font-semibold text-ink-soft">En uso</p></li>
              <li className="rounded-xl bg-slate-100 p-4"><p className="text-3xl font-extrabold text-slate-600">{count('En mantenimiento') + count('Dañada') + count('Dada de baja')}</p><p className="text-xs font-semibold text-ink-soft">No disponibles</p></li>
            </ul>
          )
        }}
      </QueryBoundary>
    </>
  )
}

/** Comunidad con sesión: cuántas tablets quedan libres hoy (`tablets/availability/`, pide sesión pero no permisos). */
function TodayAvailability() {
  const date = today()
  const query = useQuery({ queryKey: ['loans', 'availability', date, DEFAULT_HOURS], queryFn: () => services.tablets.availability(date, DEFAULT_HOURS) })
  return (
    <>
      <CardHeading icon="tablet" title="Disponibilidad de hoy" subtitle={`Tablets libres por hora de inicio, para un préstamo de ${DEFAULT_HOURS} horas`} />
      <QueryBoundary query={query}>
        {(slots) => {
          const now = new Date().toTimeString().slice(0, 5)
          const upcoming = slots.filter((s) => s.start >= now)
          if (!upcoming.length) return <p className="rounded-xl bg-slate-50 p-4 text-sm text-ink-soft">Hoy ya no quedan horas de inicio (día sin servicio o fuera del horario). Puedes apartar una tablet para otro día de la semana.</p>
          const free = upcoming.filter((s) => s.available > 0)
          return (
            <>
              <p className="mb-3 text-sm"><span className="text-3xl font-extrabold text-brand-700">{Math.max(...upcoming.map((s) => s.available))}</span> <span className="font-semibold text-ink-soft">tablet(s) libres como máximo en las próximas horas</span></p>
              <ul className="flex flex-wrap gap-2">
                {upcoming.slice(0, 8).map((s) => (
                  <li key={s.start} className={s.available ? 'rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-brand-800' : 'rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-400 line-through'}>
                    {fmtTime(s.start)} · {s.available}
                  </li>
                ))}
              </ul>
              {!free.length && <p className="mt-3 text-xs text-amber-800">No quedan tablets libres hoy: prueba con otro día al solicitarla.</p>}
            </>
          )
        }}
      </QueryBoundary>
    </>
  )
}

export default function TabletsPage() {
  const { user, canArea } = useAuth()
  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Servicios', to: '/servicios' }, { label: 'Préstamo de tablets' }]}
        title="Préstamo de tablets para apoyo académico"
        description="Dispositivos portátiles para apoyar actividades de investigación, lectura científica y estudio individual o grupal dentro de las instalaciones de la Biblioteca."
      />
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          {canArea('tablets') ? <InventorySummary /> : user ? <TodayAvailability /> : (
            <>
              <CardHeading icon="tablet" title="Disponibilidad" subtitle="Cuántas tablets quedan libres" />
              <p className="text-sm text-ink-soft">Inicia sesión con tu correo institucional para ver cuántas tablets quedan libres hoy y apartar una.</p>
              <Button to="/login" variant="soft" icon="user" className="mt-4">Iniciar sesión</Button>
            </>
          )}
        </Card>
        <Card>
          <CardHeading icon="clock" title="Condiciones del servicio" subtitle="Las condiciones oficiales las define la Biblioteca" />
          <ul className="space-y-2 text-sm text-ink-soft">
            {['Uso exclusivo dentro del campus para fines académicos.', 'Presenta tu carné institucional o tu correo institucional activo.', 'Debes estar a paz y salvo en el sistema bibliotecario.', 'La devolución se registra al finalizar el préstamo; los retrasos generan recordatorios.'].map((c) => (
              <li key={c} className="flex gap-2"><Icon name="check-circle" className="mt-0.5 shrink-0 text-brand-600" size={16} />{c}</li>
            ))}
          </ul>
          <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">Texto de ejemplo: las condiciones reales (tiempos, sanciones) deben ser confirmadas por la Biblioteca.</p>
        </Card>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button to="/mi-espacio/tablet" icon="tablet" variant="orange">Solicitar una tablet</Button>
        {canArea('tablets') && <Button to="/biblioteca/prestamos" variant="soft" icon="clipboard-list">Gestionar préstamos</Button>}
        {canArea('tablets') && <Button to="/biblioteca/tablets" variant="ghost" icon="settings">Inventario</Button>}
      </div>
    </>
  )
}
