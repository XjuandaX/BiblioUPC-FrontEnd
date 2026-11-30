import { useRules } from '@/hooks/useRules'
import type { Tablet, User } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardHeading } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { QueryBoundary } from '@/components/ui/States'
import { qk, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { useAuth } from '@/context/AuthContext'
import { LoginRequired } from '@/components/upecito/LoginRequired'
import { TabletConditionsList } from '@/components/domain/TabletConditions'
import { fmtTime, today } from '@/utils/dates'

/**
 * El resumen del inventario usa `tablets/manage/`, que pide el permiso `tablets.manage_loans`. Con la lista de
 * permisos de la sesión se decide antes de llamar: así nadie sin ese permiso recibe un 403 en esta página.
 */
const canSeeInventory = (user: Pick<User, 'role' | 'permissions'>) =>
  user.permissions ? user.permissions.includes('tablets.manage_loans') : user.role === 'administrador'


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
  const rules = useRules()
  const hours = rules.data?.tablet_loan_hours ?? 3
  const date = today()
  const query = useQuery({ queryKey: ['loans', 'availability', date, hours], queryFn: () => services.tablets.availability(date, hours) })
  return (
    <>
      <CardHeading icon="tablet" title="Disponibilidad de hoy" subtitle={`Tablets libres por hora de inicio, para un préstamo de ${hours} horas`} />
      <QueryBoundary query={query}>
        {({ slots, total }) => {
          const now = new Date().toTimeString().slice(0, 5)
          const upcoming = slots.filter((s) => s.start >= now)
          const inventory = total !== undefined && <p className="mb-2 font-semibold">Tablets en operación: {total}</p>
          if (!upcoming.length) return <>{inventory}<p className="rounded-xl bg-slate-50 p-4 text-sm text-ink-soft">Hoy ya no quedan horas de inicio (día sin servicio o fuera del horario). Puedes apartar una tablet para otro día de la semana.</p></>
          const free = upcoming.filter((s) => s.available > 0)
          return (
            <>
              {inventory}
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
  const { user } = useAuth()
  const staff = !!user && canSeeInventory(user)
  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Servicios', to: '/servicios' }, { label: 'Préstamo de tablets' }]}
        title="Préstamo de tablets para apoyo académico"
        description="Dispositivos portátiles para apoyar actividades de investigación, lectura científica y estudio individual o grupal dentro de las instalaciones de la Biblioteca."
      />
      {!user && <LoginRequired action="ver cuántas tablets quedan libres y apartar una" className="mb-6" />}
      <div className={user ? 'grid gap-6 md:grid-cols-2' : 'grid gap-6'}>
        {user && (
          <Card>
            {canSeeInventory(user) ? <InventorySummary /> : <TodayAvailability />}
          </Card>
        )}
        <Card>
          <CardHeading icon="clock" title="Condiciones del servicio" subtitle="Las condiciones oficiales las define la Biblioteca" />
          <TabletConditionsList />
        </Card>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        {user && <Button to="/mi-espacio/tablet" icon="tablet" variant="tablets">Solicitar una tablet</Button>}
        {staff && <Button to="/biblioteca/prestamos" variant="soft" icon="clipboard-list">Gestionar préstamos</Button>}
        {staff && <Button to="/biblioteca/tablets" variant="ghost" icon="settings">Inventario</Button>}
      </div>
    </>
  )
}
