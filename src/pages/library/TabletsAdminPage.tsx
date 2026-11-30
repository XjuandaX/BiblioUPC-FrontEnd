import { useMemo, useState } from 'react'
import type { Tablet, TabletStatus } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, DashboardCard } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { DataTable } from '@/components/ui/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { ListToolbar, FilterSelect } from '@/components/ui/ListToolbar'
import { Pagination, usePagination } from '@/components/ui/Pagination'
import { Modal } from '@/components/ui/Modal'
import { FormField, Input, Select } from '@/components/ui/FormField'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'

const statuses: TabletStatus[] = ['Disponible', 'Prestada', 'En mantenimiento', 'Dañada', 'Dada de baja']
/** "Prestada" la pone el sistema al entregar un préstamo: no se elige a mano. */
const manual = statuses.filter((s) => s !== 'Prestada')
type Mode = { type: 'detalle' | 'editar' | 'nuevo'; tablet?: Tablet } | null
const blank = { code: '', serial: '', model: '', accessories: '', status: 'Disponible' as TabletStatus }

/** RF21: inventario de tablets. Clic en un equipo para ver su detalle, editarlo o cambiar su estado. */
export default function TabletsAdminPage() {
  const [mode, setMode] = useState<Mode>(null)
  const [form, setForm] = useState(blank)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('todos')
  const [model, setModel] = useState('todos')
  const query = useQuery({ queryKey: qk.tablets, queryFn: () => services.tablets.list() })

  const save = useAction(
    () => services.tablets.save({ id: mode?.tablet?.id, code: form.code.trim(), serial: form.serial.trim(), model: form.model.trim(), status: form.status, accessories: form.accessories.split(',').map((a) => a.trim()).filter(Boolean) }),
    { success: 'Tablet guardada.', invalidate: ['tablets'], onSuccess: () => setMode(null) },
  )
  const setTabletStatus = useAction((v: { id: string; status: TabletStatus }) => services.tablets.setStatus(v.id, v.status), {
    success: 'Estado actualizado.',
    invalidate: ['tablets'],
    onSuccess: (t) => setMode((m) => (m?.type === 'detalle' ? { type: 'detalle', tablet: t } : m)),
  })

  const all = query.data ?? []
  const models = useMemo(() => [...new Set(all.map((t) => t.model))].sort(), [all])
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return all.filter((t) => (status === 'todos' || t.status === status) && (model === 'todos' || t.model === model) && (!q || `${t.code} ${t.serial} ${t.model} ${t.accessories.join(' ')}`.toLowerCase().includes(q)))
  }, [all, search, status, model])
  const pager = usePagination(rows, `${search}|${status}|${model}`)

  const openForm = (m: Mode) => {
    setForm(m?.tablet ? { code: m.tablet.code, serial: m.tablet.serial, model: m.tablet.model, accessories: m.tablet.accessories.join(', '), status: m.tablet.status } : blank)
    setMode(m)
  }
  const formValid = form.code.trim() && form.serial.trim() && form.model.trim()
  const tablet = mode?.tablet

  return (
    <>
      <PageHeader title="Inventario de tablets" description="Registra y administra los equipos disponibles para préstamo. Haz clic en un equipo para ver su detalle y gestionarlo." actions={<Button icon="plus" onClick={() => openForm({ type: 'nuevo' })}>Registrar tablet</Button>} />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-5 max-sm:[&>*:last-child:nth-child(odd)]:col-span-2">
        {statuses.map((s, i) => <DashboardCard key={s} label={s} value={all.filter((t) => t.status === s).length} icon={(['check-circle', 'tablet', 'settings', 'alert-triangle', 'ban'] as const)[i]} tone={(['brand', 'asesorias', 'tablets', 'capacitaciones', 'espacios'] as const)[i]} />)}
      </div>

      <Card padded={false} className="p-2 sm:p-4">
        <ListToolbar search={search} onSearch={setSearch} placeholder="Buscar por código, serial, modelo o accesorio…">
          <FilterSelect label="Estado" value={status} onChange={setStatus} options={[{ value: 'todos', label: 'Estado: todos' }, ...statuses.map((s) => ({ value: s, label: s }))]} />
          <FilterSelect label="Modelo" value={model} onChange={setModel} options={[{ value: 'todos', label: 'Modelo: todos' }, ...models.map((m) => ({ value: m, label: m }))]} />
        </ListToolbar>
        <QueryBoundary query={query}>
          {() =>
            rows.length === 0 ? (
              <EmptyState icon="tablet" title="Sin equipos" description="No hay equipos con esos filtros o búsqueda." />
            ) : (
              <>
                <DataTable
                  caption="Inventario de tablets"
                  rows={pager.slice}
                  rowKey={(t) => t.id}
                  onRowClick={(t) => setMode({ type: 'detalle', tablet: t })}
                  columns={[
                    { header: 'Código interno', cell: (t) => <span className="font-mono font-semibold">{t.code}</span> },
                    { header: 'Serial', cell: (t) => <span className="font-mono text-xs">{t.serial}</span> },
                    { header: 'Modelo', cell: (t) => t.model },
                    { header: 'Accesorios', cell: (t) => t.accessories.join(', ') || '—' },
                    { header: 'Estado', cell: (t) => <StatusBadge status={t.status} /> },
                  ]}
                />
                <Pagination page={pager.page} pages={pager.pages} total={pager.total} onChange={pager.setPage} />
              </>
            )
          }
        </QueryBoundary>
      </Card>

      {/* Detalle y gestión del equipo */}
      <Modal
        open={mode?.type === 'detalle'}
        title={tablet?.code ?? ''}
        description="Detalle del equipo"
        onClose={() => setMode(null)}
        footer={<><Button variant="ghost" onClick={() => setMode(null)}>Cerrar</Button><Button icon="pencil" onClick={() => openForm({ type: 'editar', tablet })}>Editar datos</Button></>}
      >
        {tablet && (
          <div className="space-y-4">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              {[['Serial', tablet.serial], ['Modelo', tablet.model], ['Accesorios', tablet.accessories.join(', ') || '—']].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-tint p-3"><dt className="text-[11px] font-bold uppercase text-ink-soft">{k}</dt><dd className="font-semibold">{v}</dd></div>
              ))}
              <div className="rounded-xl bg-tint p-3"><dt className="text-[11px] font-bold uppercase text-ink-soft">Estado</dt><dd><StatusBadge status={tablet.status} /></dd></div>
            </dl>
            <FormField label="Cambiar estado operativo">
              {(p) => (
                <Select {...p} value={tablet.status} disabled={tablet.status === 'Prestada'} onChange={(e) => setTabletStatus.mutate({ id: tablet.id, status: e.target.value as TabletStatus })}>
                  {(tablet.status === 'Prestada' ? statuses : manual).map((s) => <option key={s}>{s}</option>)}
                </Select>
              )}
            </FormField>
          </div>
        )}
      </Modal>

      <Modal open={mode?.type === 'editar' || mode?.type === 'nuevo'} title={mode?.type === 'nuevo' ? 'Registrar tablet' : 'Editar tablet'} onClose={() => setMode(null)} footer={<><Button variant="ghost" onClick={() => setMode(null)}>Cancelar</Button><Button icon="check" disabled={!formValid} loading={save.isPending} onClick={() => save.mutate(undefined)}>Guardar</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Código interno" required>{(p) => <Input {...p} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />}</FormField>
          <FormField label="Serial" required>{(p) => <Input {...p} value={form.serial} onChange={(e) => setForm({ ...form, serial: e.target.value })} />}</FormField>
          <FormField label="Modelo" required>{(p) => <Input {...p} value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} />}</FormField>
          <FormField label="Estado operativo">{(p) => <Select {...p} value={form.status} disabled={form.status === 'Prestada'} onChange={(e) => setForm({ ...form, status: e.target.value as TabletStatus })}>{(form.status === 'Prestada' ? statuses : manual).map((s) => <option key={s}>{s}</option>)}</Select>}</FormField>
          <FormField label="Accesorios" hint="Separados por coma" className="sm:col-span-2">{(p) => <Input {...p} value={form.accessories} onChange={(e) => setForm({ ...form, accessories: e.target.value })} placeholder="Cargador, Funda" />}</FormField>
        </div>
      </Modal>
    </>
  )
}
