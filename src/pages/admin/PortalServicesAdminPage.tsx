import { useMemo, useState } from 'react'
import type { ManagedService } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { DataTable } from '@/components/ui/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { ListToolbar } from '@/components/ui/ListToolbar'
import { Modal } from '@/components/ui/Modal'
import { FormField, Input, Select, Textarea } from '@/components/ui/FormField'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'

type Draft = ManagedService & { originalSlug?: string }
const blank: Draft = { slug: '', categoryId: '', categoryName: '', name: '', summary: '', description: '', audience: '', howTo: '', schedule: '', accessUrl: '', requiresLogin: true, published: true, active: true }

const slugify = (text: string) =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 160)

/** Estado visible en el portal: oculto, fuera de servicio o publicado. */
const stateOf = (s: ManagedService) => (!s.published ? 'Oculto' : !s.active ? 'No disponible' : 'Publicado')

/**
 * HU-01 (2.1.0): servicios que muestra el portal. No se borran: «Publicado» lo muestra u oculta y «Disponible» lo deja
 * listado pero deshabilitado. Permiso `portal.manage_content`.
 */
export default function PortalServicesAdminPage() {
  const [draft, setDraft] = useState<Draft | null>(null)
  const [touched, setTouched] = useState(false)
  const [search, setSearch] = useState('')
  const query = useQuery({ queryKey: [...qk.services, 'manage'], queryFn: () => services.content.listManagedServices() })
  const categories = useQuery({ queryKey: [...qk.services, 'categories'], queryFn: () => services.content.listServiceCategories(), enabled: !!draft })
  const save = useAction((d: Draft) => services.content.saveService(d, d.originalSlug), { success: 'Servicio guardado.', invalidate: ['services'], onSuccess: () => setDraft(null) })

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (query.data ?? []).filter((s) => !q || `${s.name} ${s.summary} ${s.categoryName}`.toLowerCase().includes(q))
  }, [query.data, search])

  const errors = draft && touched ? {
    name: draft.name.trim().length < 3 ? 'Escribe el nombre (mínimo 3 caracteres).' : undefined,
    slug: !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(draft.slug) ? 'Solo minúsculas, números y guiones (p. ej. reserva-de-espacios).' : undefined,
    categoryId: !draft.categoryId ? 'Elige una categoría.' : undefined,
    summary: !draft.summary.trim() ? 'Escribe el resumen de la tarjeta.' : draft.summary.length > 255 ? 'Máximo 255 caracteres.' : undefined,
    description: !draft.description.trim() ? 'Escribe la descripción.' : undefined,
    audience: !draft.audience.trim() ? 'Indica a quién va dirigido.' : undefined,
    howTo: !draft.howTo.trim() ? 'Indica cómo se solicita.' : undefined,
    schedule: !draft.schedule.trim() ? 'Indica el horario.' : undefined,
  } : {}
  const submit = () => {
    if (!draft) return
    setTouched(true)
    const d = draft
    const ok = d.name.trim().length >= 3 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(d.slug) && d.categoryId && d.summary.trim() && d.summary.length <= 255 && d.description.trim() && d.audience.trim() && d.howTo.trim() && d.schedule.trim()
    if (ok) save.mutate(d)
  }
  const set = (patch: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...patch } : d))

  return (
    <>
      <PageHeader
        title="Servicios del portal"
        description="Lo que la comunidad ve en Servicios y en Inicio: qué es cada servicio, para quién, cómo se solicita y su horario. Un servicio no se borra: se oculta o se marca como no disponible."
        actions={<Button icon="plus" onClick={() => { setTouched(false); setDraft(blank) }}>Crear servicio</Button>}
      />
      <Card padded={false} className="p-2 sm:p-4">
        <ListToolbar search={search} onSearch={setSearch} placeholder="Buscar por nombre, resumen o categoría…" />
        <QueryBoundary query={query}>
          {() =>
            rows.length === 0 ? (
              <EmptyState icon="layout-grid" title="Sin servicios" description={query.data?.length ? 'Ningún servicio coincide con la búsqueda.' : 'Aún no hay servicios. Crea el primero con «Crear servicio».'} />
            ) : (
              <DataTable
                caption="Servicios del portal"
                rows={rows}
                rowKey={(s) => s.slug}
                onRowClick={(s) => { setTouched(false); setDraft({ ...s, originalSlug: s.slug }) }}
                columns={[
                  { header: 'Servicio', cell: (s) => <><p className="font-semibold">{s.name}</p><p className="text-xs text-ink-soft">{s.summary}</p></> },
                  { header: 'Categoría', cell: (s) => s.categoryName },
                  { header: 'Enlace', cell: (s) => <span className="font-mono text-xs">{s.accessUrl || 'Presencial'}</span> },
                  { header: 'Estado', cell: (s) => <StatusBadge status={stateOf(s)} tone={!s.published ? 'gray' : !s.active ? 'amber' : 'green'} /> },
                ]}
              />
            )
          }
        </QueryBoundary>
      </Card>

      <Modal
        open={!!draft}
        size="lg"
        title={draft?.originalSlug ? 'Editar servicio' : 'Crear servicio'}
        onClose={() => setDraft(null)}
        footer={<><Button variant="ghost" onClick={() => setDraft(null)}>Cancelar</Button><Button icon="check" loading={save.isPending} onClick={submit}>Guardar</Button></>}
      >
        {draft && (
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Nombre" required error={errors.name}>
              {(p) => <Input {...p} value={draft.name} invalid={p['aria-invalid']} onChange={(e) => set({ name: e.target.value, ...(draft.originalSlug ? {} : { slug: slugify(e.target.value) }) })} />}
            </FormField>
            <FormField label="Identificador (slug)" required hint="Va en la dirección del servicio; no se repite." error={errors.slug}>
              {(p) => <Input {...p} value={draft.slug} invalid={p['aria-invalid']} onChange={(e) => set({ slug: e.target.value.toLowerCase() })} />}
            </FormField>
            <FormField label="Categoría" required error={errors.categoryId}>
              {(p) => (
                <Select {...p} value={draft.categoryId} invalid={p['aria-invalid']} onChange={(e) => set({ categoryId: e.target.value })}>
                  <option value="">Selecciona…</option>
                  {(categories.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
              )}
            </FormField>
            <FormField label="Enlace" hint="Ruta del portal (p. ej. /espacios) o dirección web. Vacío = atención presencial.">
              {(p) => <Input {...p} value={draft.accessUrl} placeholder="/espacios" onChange={(e) => set({ accessUrl: e.target.value })} />}
            </FormField>
            <FormField label="Resumen de la tarjeta" required error={errors.summary} className="sm:col-span-2">
              {(p) => <Input {...p} maxLength={255} value={draft.summary} invalid={p['aria-invalid']} onChange={(e) => set({ summary: e.target.value })} />}
            </FormField>
            <FormField label="Descripción" required error={errors.description} className="sm:col-span-2">
              {(p) => <Textarea {...p} rows={3} value={draft.description} invalid={p['aria-invalid']} onChange={(e) => set({ description: e.target.value })} />}
            </FormField>
            <FormField label="Dirigido a" required error={errors.audience}>
              {(p) => <Input {...p} maxLength={255} value={draft.audience} invalid={p['aria-invalid']} onChange={(e) => set({ audience: e.target.value })} />}
            </FormField>
            <FormField label="Horario" required error={errors.schedule}>
              {(p) => <Input {...p} value={draft.schedule} invalid={p['aria-invalid']} onChange={(e) => set({ schedule: e.target.value })} />}
            </FormField>
            <FormField label="Cómo solicitarlo" required error={errors.howTo} className="sm:col-span-2">
              {(p) => <Textarea {...p} rows={2} value={draft.howTo} invalid={p['aria-invalid']} onChange={(e) => set({ howTo: e.target.value })} />}
            </FormField>
            <fieldset className="grid gap-2 rounded-xl bg-tint p-3 text-sm sm:col-span-2">
              <legend className="sr-only">Visibilidad</legend>
              <label className="flex gap-3"><input type="checkbox" className="mt-0.5 size-5 accent-brand-700" checked={draft.published} onChange={(e) => set({ published: e.target.checked })} /><span><strong>Publicado</strong>: aparece en el portal.</span></label>
              <label className="flex gap-3"><input type="checkbox" className="mt-0.5 size-5 accent-brand-700" checked={draft.active} onChange={(e) => set({ active: e.target.checked })} /><span><strong>Disponible</strong>: si se desmarca, se sigue viendo pero como «Temporalmente no disponible».</span></label>
              <label className="flex gap-3"><input type="checkbox" className="mt-0.5 size-5 accent-brand-700" checked={draft.requiresLogin} onChange={(e) => set({ requiresLogin: e.target.checked })} /><span><strong>Pide iniciar sesión</strong> antes de abrir el enlace.</span></label>
            </fieldset>
          </div>
        )}
      </Modal>
    </>
  )
}
