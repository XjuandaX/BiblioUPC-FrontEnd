import { useMemo, useState } from 'react'
import type { ManagedResource, ResourceCategory } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardHeading } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { DataTable } from '@/components/ui/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Modal } from '@/components/ui/Modal'
import { FormField, Input, Select, Textarea } from '@/components/ui/FormField'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'

type ResourceDraft = { id?: string; categoryId: string; name: string; description: string; url: string; requiresLogin: boolean; active: boolean; order: number }
type CategoryDraft = { id?: string; name: string; description: string; order: number }

const isUrl = (v: string) => /^https?:\/\/\S+$/i.test(v.trim())

/** HU-03: la Biblioteca administra las bases de datos y recursos que se publican en Recursos. */
export default function ResourcesAdminPage() {
  const [text, setText] = useState('')
  const [category, setCategory] = useState('todas')
  const [state, setState] = useState<'todos' | 'activos' | 'inactivos'>('todos')
  const [draft, setDraft] = useState<ResourceDraft | null>(null)
  const [categoryDraft, setCategoryDraft] = useState<CategoryDraft | null>(null)
  const [touched, setTouched] = useState(false)
  const [toDelete, setToDelete] = useState<ManagedResource | null>(null)
  const [categoryToDelete, setCategoryToDelete] = useState<ResourceCategory | null>(null)

  const categories = useQuery({ queryKey: qk.resourceCategories, queryFn: () => services.content.listResourceCategories() })
  const query = useQuery({ queryKey: qk.managedResources, queryFn: () => services.content.listManagedResources() })

  const close = () => { setDraft(null); setCategoryDraft(null); setTouched(false) }
  const save = useAction((d: ResourceDraft) => services.content.saveResource(d), { success: 'Recurso guardado.', invalidate: ['resources'], onSuccess: close })
  const toggle = useAction((r: ManagedResource) => services.content.saveResource({ id: r.id, categoryId: r.categoryId, name: r.name, url: r.url, active: !r.active }), {
    success: (r) => (r.active ? 'El recurso volvió a publicarse.' : 'El recurso se ocultó del portal.'),
    invalidate: ['resources'],
  })
  const remove = useAction((id: string) => services.content.removeResource(id), { success: 'Recurso eliminado.', invalidate: ['resources'], onSuccess: () => setToDelete(null) })
  const saveCategory = useAction((d: CategoryDraft) => services.content.saveResourceCategory(d), { success: 'Categoría guardada.', invalidate: ['resources'], onSuccess: close })
  const removeCategory = useAction((id: string) => services.content.removeResourceCategory(id), {
    success: 'Categoría eliminada.',
    invalidate: ['resources'],
    onSuccess: () => setCategoryToDelete(null),
    onError: () => { setCategoryToDelete(null) },
  })

  const all = query.data ?? []
  const rows = useMemo(
    () =>
      all.filter(
        (r) =>
          (category === 'todas' || r.categoryId === category) &&
          (state === 'todos' || (state === 'activos') === r.active) &&
          (!text || `${r.name} ${r.description} ${r.url}`.toLowerCase().includes(text.toLowerCase())),
      ),
    [all, text, category, state],
  )
  const count = (id: string) => all.filter((r) => r.categoryId === id).length

  const resourceErrors = draft && touched ? {
    name: !draft.name.trim() ? 'El nombre es obligatorio.' : draft.name.length > 150 ? 'Máximo 150 caracteres.' : undefined,
    categoryId: !draft.categoryId ? 'Selecciona una categoría.' : undefined,
    url: !isUrl(draft.url) ? 'Escribe un enlace que empiece por http:// o https://.' : undefined,
  } : {}
  const submitResource = () => {
    if (!draft) return
    if (!draft.name.trim() || draft.name.length > 150 || !draft.categoryId || !isUrl(draft.url)) return setTouched(true)
    save.mutate(draft)
  }
  const categoryError = categoryDraft && touched && (!categoryDraft.name.trim() || categoryDraft.name.length > 100) ? 'El nombre es obligatorio (máximo 100 caracteres).' : undefined
  const submitCategory = () => {
    if (!categoryDraft) return
    if (!categoryDraft.name.trim() || categoryDraft.name.length > 100) return setTouched(true)
    saveCategory.mutate(categoryDraft)
  }
  const newResource = () => {
    setTouched(false)
    setDraft({ categoryId: category !== 'todas' ? category : categories.data?.[0]?.id ?? '', name: '', description: '', url: '', requiresLogin: false, active: true, order: 0 })
  }

  return (
    <>
      <PageHeader
        title="Recursos académicos"
        description="Administra las bases de datos suscritas y los recursos institucionales que se publican en la sección Recursos del portal."
        actions={<>
          <Button variant="soft" icon="plus" onClick={() => { setTouched(false); setCategoryDraft({ name: '', description: '', order: categories.data?.length ?? 0 }) }}>Nueva categoría</Button>
          <Button icon="plus" disabled={!categories.data?.length} onClick={newResource}>Nuevo recurso</Button>
        </>}
      />

      <Card className="mb-6">
        <CardHeading icon="layout-grid" title="Categorías" subtitle="Agrupan los recursos en el portal; se muestran en el orden indicado" />
        <QueryBoundary query={categories} isEmpty={(d) => d.length === 0} empty={<EmptyState icon="layout-grid" title="Aún no hay categorías" description="Crea la primera categoría (p. ej. “Bases de datos suscritas”) para poder registrar recursos." />}>
          {(list) => (
            <ul className="divide-y divide-line">
              {list.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{c.name} <span className="ml-1 rounded bg-tint px-1.5 py-0.5 text-[11px] font-bold text-ink-soft">{count(c.id)} {count(c.id) === 1 ? 'recurso' : 'recursos'}</span></p>
                    {c.description && <p className="text-xs text-ink-soft">{c.description}</p>}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Button size="sm" variant="soft" icon="pencil" onClick={() => { setTouched(false); setCategoryDraft({ ...c }) }}>Editar</Button>
                    <Button size="sm" variant="dangerSoft" icon="trash" disabled={count(c.id) > 0} onClick={() => setCategoryToDelete(c)}>Eliminar</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </QueryBoundary>
      </Card>

      <Card className="mb-4 grid gap-3 sm:grid-cols-3">
        <label className="relative">
          <span className="sr-only">Buscar recurso</span>
          <Icon name="search" size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" />
          <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Buscar por nombre o enlace…" className="pl-9" />
        </label>
        <label><span className="sr-only">Categoría</span><Select value={category} onChange={(e) => setCategory(e.target.value)}><option value="todas">Categoría: todas</option>{(categories.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></label>
        <label><span className="sr-only">Estado</span><Select value={state} onChange={(e) => setState(e.target.value as typeof state)}><option value="todos">Estado: todos</option><option value="activos">Publicados</option><option value="inactivos">Ocultos</option></Select></label>
      </Card>

      <p className="mb-2 text-xs text-ink-soft">Los recursos <strong>ocultos</strong> no se muestran en el portal pero se conservan. Si un recurso requiere cuenta institucional, el enlace solo se entrega a usuarios con sesión iniciada.</p>
      <Card padded={false} className="p-2 sm:p-4">
        <QueryBoundary query={query}>
          {() => rows.length === 0 ? (
            <EmptyState icon="database" title={all.length ? 'Sin resultados' : 'Aún no hay recursos'} description={all.length ? 'Ajusta la búsqueda o los filtros.' : 'Usa “Nuevo recurso” para publicar la primera base de datos o recurso institucional.'} />
          ) : (
            <DataTable
              caption="Recursos académicos"
              rows={rows}
              rowKey={(r) => r.id}
              columns={[
                { header: 'Recurso', cell: (r) => <div className="min-w-0"><p className="font-semibold">{r.name}</p><a href={r.url} target="_blank" rel="noreferrer" className="block max-w-xs truncate text-xs text-brand-700 hover:underline">{r.url}</a></div> },
                { header: 'Categoría', cell: (r) => r.categoryName },
                { header: 'Acceso', cell: (r) => r.requiresLogin ? <span className="flex items-center gap-1 text-xs font-semibold"><Icon name="lock" size={12} />Cuenta institucional</span> : <span className="text-xs text-ink-soft">Libre</span> },
                { header: 'Estado', cell: (r) => <StatusBadge status={r.active ? 'Publicado' : 'Oculto'} /> },
                {
                  header: 'Acciones',
                  hideLabelOnMobile: true,
                  cell: (r) => (
                    <div className="flex flex-wrap gap-1.5">
                      <Button size="sm" variant="soft" icon="pencil" onClick={() => { setTouched(false); setDraft({ id: r.id, categoryId: r.categoryId, name: r.name, description: r.description, url: r.url, requiresLogin: r.requiresLogin, active: r.active, order: r.order }) }}>Editar</Button>
                      <Button size="sm" variant="ghost" icon={r.active ? 'eye-off' : 'eye'} onClick={() => toggle.mutate(r)}>{r.active ? 'Ocultar' : 'Publicar'}</Button>
                      <Button size="sm" variant="dangerSoft" icon="trash" onClick={() => setToDelete(r)}>Eliminar</Button>
                    </div>
                  ),
                },
              ]}
            />
          )}
        </QueryBoundary>
      </Card>

      <Modal open={!!draft} title={draft?.id ? 'Editar recurso' : 'Nuevo recurso'} description="Base de datos suscrita o recurso institucional que se publica en la sección Recursos." onClose={close} footer={<><Button variant="ghost" onClick={close}>Cancelar</Button><Button icon="check" loading={save.isPending} onClick={submitResource}>Guardar recurso</Button></>}>
        {draft && (
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Nombre del recurso" required error={resourceErrors.name} className="sm:col-span-2">{(p) => <Input {...p} maxLength={150} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} invalid={p['aria-invalid']} />}</FormField>
            <FormField label="Categoría" required error={resourceErrors.categoryId}>{(p) => <Select {...p} value={draft.categoryId} onChange={(e) => setDraft({ ...draft, categoryId: e.target.value })} invalid={p['aria-invalid']}><option value="">Selecciona…</option>{(categories.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>}</FormField>
            <FormField label="Orden dentro de la categoría" hint="0 = primero.">{(p) => <Input {...p} type="number" min={0} value={draft.order} onChange={(e) => setDraft({ ...draft, order: Math.max(0, Number(e.target.value)) })} />}</FormField>
            <FormField label="Enlace" required error={resourceErrors.url} className="sm:col-span-2">{(p) => <Input {...p} type="url" placeholder="https://…" value={draft.url} onChange={(e) => setDraft({ ...draft, url: e.target.value })} invalid={p['aria-invalid']} />}</FormField>
            <FormField label="Descripción" className="sm:col-span-2">{(p) => <Textarea {...p} rows={3} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />}</FormField>
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="size-4 accent-brand-700" checked={draft.requiresLogin} onChange={(e) => setDraft({ ...draft, requiresLogin: e.target.checked })} />Requiere cuenta institucional</label>
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="size-4 accent-brand-700" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} />Publicado en el portal</label>
          </div>
        )}
      </Modal>

      <Modal open={!!categoryDraft} title={categoryDraft?.id ? 'Editar categoría' : 'Nueva categoría'} onClose={close} footer={<><Button variant="ghost" onClick={close}>Cancelar</Button><Button icon="check" loading={saveCategory.isPending} onClick={submitCategory}>Guardar categoría</Button></>}>
        {categoryDraft && (
          <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
            <FormField label="Nombre" required error={categoryError}>{(p) => <Input {...p} maxLength={100} value={categoryDraft.name} onChange={(e) => setCategoryDraft({ ...categoryDraft, name: e.target.value })} invalid={p['aria-invalid']} />}</FormField>
            <FormField label="Orden" hint="0 = primera.">{(p) => <Input {...p} type="number" min={0} value={categoryDraft.order} onChange={(e) => setCategoryDraft({ ...categoryDraft, order: Math.max(0, Number(e.target.value)) })} />}</FormField>
            <FormField label="Descripción" className="sm:col-span-2">{(p) => <Textarea {...p} rows={2} value={categoryDraft.description} onChange={(e) => setCategoryDraft({ ...categoryDraft, description: e.target.value })} />}</FormField>
          </div>
        )}
      </Modal>

      <ConfirmDialog open={!!toDelete} title="¿Eliminar recurso?" message={toDelete ? `“${toDelete.name}” se eliminará definitivamente. Si solo quieres retirarlo del portal, usa “Ocultar”.` : undefined} confirmLabel="Eliminar" tone="danger" loading={remove.isPending} onCancel={() => setToDelete(null)} onConfirm={() => toDelete && remove.mutate(toDelete.id)} />
      <ConfirmDialog open={!!categoryToDelete} title="¿Eliminar categoría?" message={categoryToDelete ? `La categoría “${categoryToDelete.name}” se eliminará definitivamente.` : undefined} confirmLabel="Eliminar" tone="danger" loading={removeCategory.isPending} onCancel={() => setCategoryToDelete(null)} onConfirm={() => categoryToDelete && removeCategory.mutate(categoryToDelete.id)} />
    </>
  )
}
