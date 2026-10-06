import { useState } from 'react'
import type { Tablet, TabletStatus } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, DashboardCard } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Segmented'
import { DataTable } from '@/components/ui/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { Modal } from '@/components/ui/Modal'
import { FormField, Input, Select } from '@/components/ui/FormField'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'

const statuses: TabletStatus[] = ['Disponible', 'Prestada', 'En mantenimiento', 'No disponible']
type Mode = { type: 'ver' | 'editar' | 'nuevo'; tablet?: Tablet } | null
const blank = { code: '', serial: '', model: '', accessories: '', status: 'Disponible' as TabletStatus }

/** RF21: inventario de tablets (ver, editar, cambiar estado). El préstamo real se implementa después. */
export default function TabletsAdminPage() {
  const [filter, setFilter] = useState<TabletStatus | 'Todas'>('Todas')
  const [mode, setMode] = useState<Mode>(null)
  const [form, setForm] = useState(blank)
  const query = useQuery({ queryKey: qk.tablets, queryFn: () => services.tablets.list() })

  const save = useAction(
    () => services.tablets.save({ id: mode?.tablet?.id, code: form.code.trim(), serial: form.serial.trim(), model: form.model.trim(), status: form.status, accessories: form.accessories.split(',').map((a) => a.trim()).filter(Boolean) }),
    { success: 'Tablet guardada.', invalidate: ['tablets'], onSuccess: () => setMode(null) },
  )
  const setStatus = useAction((v: { id: string; status: TabletStatus }) => services.tablets.setStatus(v.id, v.status), { success: 'Estado actualizado.', invalidate: ['tablets'] })

  const openForm = (m: Mode) => {
    setForm(m?.tablet ? { code: m.tablet.code, serial: m.tablet.serial, model: m.tablet.model, accessories: m.tablet.accessories.join(', '), status: m.tablet.status } : blank)
    setMode(m)
  }
  const formValid = form.code.trim() && form.serial.trim() && form.model.trim()

  return (
    <>
      <PageHeader title="Inventario de tablets" description="Registra y administra los equipos disponibles para préstamo." actions={<Button icon="plus" onClick={() => openForm({ type: 'nuevo' })}>Registrar tablet</Button>} />
      <QueryBoundary query={query}>
        {(all) => (
          <>
            <div className="mb-6 grid gap-4 sm:grid-cols-4">
              {statuses.map((s, i) => <DashboardCard key={s} label={s} value={all.filter((t) => t.status === s).length} icon="tablet" tone={(['brand', 'cyan', 'orange', 'violet'] as const)[i]} />)}
            </div>
            <Card padded={false} className="p-2 sm:p-4">
              <div className="mb-4 px-2 pt-2"><Segmented label="Filtrar por estado" value={filter} onChange={setFilter} options={(['Todas', ...statuses] as const).map((s) => ({ value: s, label: s }))} /></div>
              {all.filter((t) => filter === 'Todas' || t.status === filter).length === 0 ? <EmptyState icon="tablet" title="Sin equipos" /> : (
                <DataTable
                  caption="Inventario de tablets"
                  rows={all.filter((t) => filter === 'Todas' || t.status === filter)}
                  rowKey={(t) => t.id}
                  columns={[
                    { header: 'Código interno', cell: (t) => <span className="font-mono font-semibold">{t.code}</span> },
                    { header: 'Serial', cell: (t) => <span className="font-mono text-xs">{t.serial}</span> },
                    { header: 'Modelo', cell: (t) => t.model },
                    { header: 'Accesorios', cell: (t) => t.accessories.join(', ') || '—' },
                    { header: 'Estado', cell: (t) => <StatusBadge status={t.status} /> },
                    {
                      header: 'Acciones',
                      hideLabelOnMobile: true,
                      cell: (t) => (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Button size="sm" variant="ghost" icon="eye" onClick={() => openForm({ type: 'ver', tablet: t })}>Ver</Button>
                          <Button size="sm" variant="soft" icon="pencil" onClick={() => openForm({ type: 'editar', tablet: t })}>Editar</Button>
                          <label>
                            <span className="sr-only">Cambiar estado de {t.code}</span>
                            <Select value={t.status} onChange={(e) => setStatus.mutate({ id: t.id, status: e.target.value as TabletStatus })} className="!h-8 !py-0 text-xs">
                              {statuses.map((s) => <option key={s}>{s}</option>)}
                            </Select>
                          </label>
                        </div>
                      ),
                    },
                  ]}
                />
              )}
            </Card>
          </>
        )}
      </QueryBoundary>

      <Modal open={mode?.type === 'ver'} title={mode?.tablet?.code ?? ''} description="Detalle del equipo" onClose={() => setMode(null)}>
        {mode?.tablet && (
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            {[['Serial', mode.tablet.serial], ['Modelo', mode.tablet.model], ['Accesorios', mode.tablet.accessories.join(', ') || '—'], ['Estado', mode.tablet.status]].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-tint p-3"><dt className="text-[11px] font-bold uppercase text-ink-soft">{k}</dt><dd className="font-semibold">{v}</dd></div>
            ))}
          </dl>
        )}
      </Modal>

      <Modal open={mode?.type === 'editar' || mode?.type === 'nuevo'} title={mode?.type === 'nuevo' ? 'Registrar tablet' : 'Editar tablet'} onClose={() => setMode(null)} footer={<><Button variant="ghost" onClick={() => setMode(null)}>Cancelar</Button><Button icon="check" disabled={!formValid} loading={save.isPending} onClick={() => save.mutate(undefined)}>Guardar</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Código interno" required>{(p) => <Input {...p} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />}</FormField>
          <FormField label="Serial" required>{(p) => <Input {...p} value={form.serial} onChange={(e) => setForm({ ...form, serial: e.target.value })} />}</FormField>
          <FormField label="Modelo" required>{(p) => <Input {...p} value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} />}</FormField>
          <FormField label="Estado operativo">{(p) => <Select {...p} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as TabletStatus })}>{statuses.map((s) => <option key={s}>{s}</option>)}</Select>}</FormField>
          <FormField label="Accesorios" hint="Separados por coma" className="sm:col-span-2">{(p) => <Input {...p} value={form.accessories} onChange={(e) => setForm({ ...form, accessories: e.target.value })} placeholder="Cargador, Funda" />}</FormField>
        </div>
      </Modal>
    </>
  )
}
