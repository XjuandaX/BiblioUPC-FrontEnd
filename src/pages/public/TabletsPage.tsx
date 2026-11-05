import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardHeading } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { QueryBoundary } from '@/components/ui/States'
import { qk, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { useAuth } from '@/context/AuthContext'

export default function TabletsPage() {
  const { canArea } = useAuth()
  const query = useQuery({ queryKey: qk.tablets, queryFn: () => services.tablets.list() })
  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Servicios', to: '/servicios' }, { label: 'Préstamo de tablets' }]}
        title="Préstamo de tablets para apoyo académico"
        description="Dispositivos portátiles para apoyar actividades de investigación, lectura científica y estudio individual o grupal dentro de las instalaciones de la Biblioteca."
      />
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeading icon="tablet" title="Disponibilidad actual" subtitle="Resumen del inventario (datos de demostración)" />
          <QueryBoundary query={query}>
            {(list) => {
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
