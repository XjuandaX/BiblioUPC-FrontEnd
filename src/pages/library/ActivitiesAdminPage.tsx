import { useMemo, useState } from 'react'
import type { ActivityItem } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { DataTable } from '@/components/ui/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { ListToolbar, FilterSelect } from '@/components/ui/ListToolbar'
import { Pagination, usePagination } from '@/components/ui/Pagination'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Modal } from '@/components/ui/Modal'
import { FormField, Input, Select, Textarea } from '@/components/ui/FormField'
import { activityPlaces } from '@/config/activities'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { fmtShort, fmtTime, today } from '@/utils/dates'

type Draft = Partial<ActivityItem> & { title: string }
const blank: Draft = { title: '', description: '', date: '', time: '09:00', place: activityPlaces[0] }

/** Gestión de actividades (área "Actividades"): crear, editar, registrar el resumen de las realizadas y eliminar. */
export default function ActivitiesAdminPage() {
  const [draft, setDraft] = useState<Draft | null>(null)
  const [touched, setTouched] = useState(false)
  const [toDelete, setToDelete] = useState<ActivityItem | null>(null)
  const query = useQuery({ queryKey: qk.activities, queryFn: () => services.content.listActivities() })
  const save = useAction((d: Draft) => services.content.saveActivity(d), { success: 'Actividad guardada.', invalidate: ['activities'], onSuccess: () => setDraft(null) })
  const remove = useAction((id: string) => services.content.removeActivity(id), { success: 'Actividad eliminada.', invalidate: ['activities'], onSuccess: () => setToDelete(null) })

  const errors = {
    title: touched && !draft?.title.trim() ? 'El nombre es obligatorio.' : undefined,
    date: touched && !draft?.date ? 'Selecciona la fecha.' : undefined,
  }
  const submit = () => {
    if (!draft) return
    if (!draft.title.trim() || !draft.date) return setTouched(true)
    save.mutate(draft)
  }
  const open = (d: Draft) => { setTouched(false); setDraft(d) }
  const isPast = (a: Partial<ActivityItem>) => !!a.date && a.date < today()

  const [search, setSearch] = useState('')
  const [state, setState] = useState('todas')
  const [date, setDate] = useState('')
  const [place, setPlace] = useState('todos')
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (query.data ?? [])
      .filter((a) => (state === 'todas' || (state === 'realizada') === isPast(a)) && (!date || a.date === date) && (place === 'todos' || a.place === place) && (!q || `${a.title} ${a.place} ${a.description}`.toLowerCase().includes(q)))
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [query.data, search, state, date, place])
  const pager = usePagination(rows, `${search}|${state}|${date}|${place}`)

  return (
    <>
      <PageHeader title="Actividades" description="Programa las actividades de la Biblioteca y registra el resumen de las que ya se realizaron." actions={<Button icon="plus" onClick={() => open(blank)}>Nueva actividad</Button>} />
      {/* El backend aún no tiene el modelo de actividades: lo que se guarda aquí vive en memoria (mock/db.ts). */}
      <p role="note" className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <strong>Módulo en demostración.</strong> Las actividades que crees o edites aquí no se guardan en el servidor y se pierden al recargar la página.
      </p>
      <Card padded={false} className="p-2 sm:p-4">
        <ListToolbar search={search} onSearch={setSearch} placeholder="Buscar por nombre, lugar o descripción…">
          <FilterSelect label="Estado" value={state} onChange={setState} options={[{ value: 'todas', label: 'Estado: todas' }, { value: 'programada', label: 'Programadas' }, { value: 'realizada', label: 'Realizadas' }]} />
          <label className="flex items-center gap-2 text-sm font-semibold text-ink-soft">
            <span className="sr-only">Fecha</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Filtrar por fecha" className="h-9 rounded-lg border border-line-strong bg-white px-3 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20" />
            {date && <button type="button" onClick={() => setDate('')} className="text-xs font-bold text-brand-700 hover:underline">Quitar fecha</button>}
          </label>
          <FilterSelect label="Lugar" value={place} onChange={setPlace} options={[{ value: 'todos', label: 'Lugar: todos' }, ...activityPlaces.map((p) => ({ value: p, label: p }))]} />
        </ListToolbar>
        <QueryBoundary query={query}>
          {() => rows.length === 0 ? <EmptyState icon="calendar" title="Sin resultados" description="No hay actividades con esos filtros o búsqueda." /> : (
            <>
            <DataTable
              caption="Actividades"
              rows={pager.slice}
              rowKey={(a) => a.id}
              columns={[
                { header: 'Actividad', cell: (a) => <><p className="font-semibold">{a.title}</p><p className="text-xs text-ink-soft">{a.place}</p></> },
                { header: 'Fecha y hora', cell: (a) => `${fmtShort(a.date)} · ${fmtTime(a.time)}` },
                { header: 'Estado', cell: (a) => <StatusBadge status={isPast(a) ? 'Realizada' : 'Programada'} tone={isPast(a) ? 'gray' : 'green'} /> },
                {
                  header: 'Acciones',
                  hideLabelOnMobile: true,
                  cell: (a) => (
                    <div className="flex gap-1.5">
                      <Button size="sm" variant="soft" icon="pencil" aria-label={`Editar ${a.title}`} title="Editar" onClick={() => open(a)} />
                      <Button size="sm" variant="dangerSoft" icon="trash" aria-label={`Eliminar ${a.title}`} title="Eliminar" onClick={() => setToDelete(a)} />
                    </div>
                  ),
                },
              ]}
            />
            <Pagination page={pager.page} pages={pager.pages} total={pager.total} onChange={pager.setPage} />
            </>
          )}
        </QueryBoundary>
      </Card>

      <Modal open={!!draft} title={draft?.id ? 'Editar actividad' : 'Nueva actividad'} onClose={() => setDraft(null)} footer={<><Button variant="ghost" onClick={() => setDraft(null)}>Cancelar</Button><Button icon="check" loading={save.isPending} onClick={submit}>Guardar</Button></>}>
        {draft && (
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Nombre" required error={errors.title} className="sm:col-span-2">{(p) => <Input {...p} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} invalid={p['aria-invalid']} />}</FormField>
            <FormField label="Fecha" required error={errors.date}>{(p) => <Input {...p} type="date" value={draft.date ?? ''} onChange={(e) => setDraft({ ...draft, date: e.target.value })} invalid={p['aria-invalid']} />}</FormField>
            <FormField label="Hora">{(p) => <Input {...p} type="time" value={draft.time ?? ''} onChange={(e) => setDraft({ ...draft, time: e.target.value })} />}</FormField>
            <FormField label="Lugar" className="sm:col-span-2">{(p) => <Select {...p} value={draft.place} onChange={(e) => setDraft({ ...draft, place: e.target.value })}>{activityPlaces.map((l) => <option key={l}>{l}</option>)}</Select>}</FormField>
            <FormField label="Descripción" className="sm:col-span-2">{(p) => <Textarea {...p} value={draft.description ?? ''} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />}</FormField>
            {isPast(draft) && (
              <FormField label="Resumen de lo realizado" hint="Se muestra en el historial de actividades." className="sm:col-span-2">{(p) => <Textarea {...p} rows={3} value={draft.summary ?? ''} onChange={(e) => setDraft({ ...draft, summary: e.target.value })} />}</FormField>
            )}
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!toDelete} title="¿Eliminar actividad?" message={toDelete ? `“${toDelete.title}” se eliminará definitivamente.` : undefined} confirmLabel="Eliminar" tone="danger" loading={remove.isPending} onCancel={() => setToDelete(null)} onConfirm={() => toDelete && remove.mutate(toDelete.id)} />
    </>
  )
}
