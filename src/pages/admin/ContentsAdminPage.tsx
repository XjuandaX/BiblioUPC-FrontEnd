import { useMemo, useState } from 'react'
import type { ContentItem, ContentStatus, ContentType } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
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
import { fmt, fmtDateTime, fmtShort } from '@/utils/dates'

const types: ContentType[] = ['Servicio', 'Aviso', 'Informativo']
const statuses: ContentStatus[] = ['Publicado', 'Borrador', 'Oculto']
const locations = ['Sección Servicios', 'Banner informativo', 'Agenda de actividades', 'Recursos y guías', 'Banner de alertas']
/** Solo ilustran cómo se verá la lista cuando todavía no hay contenidos reales. */
const exampleContents = [
  { title: 'Horario especial por semana institucional', type: 'Aviso' as ContentType, status: 'Publicado' as ContentStatus, location: 'Banner informativo' },
  { title: 'Nueva guía para consultar el catálogo', type: 'Informativo' as ContentType, status: 'Borrador' as ContentStatus, location: 'Recursos y guías' },
  { title: 'Convocatoria a taller de citación', type: 'Informativo' as ContentType, status: 'Oculto' as ContentStatus, location: 'Agenda de actividades' },
]
const typeIcon: Record<ContentType, string> = { Servicio: 'layout-grid', Aviso: 'alert-triangle', Informativo: 'file-text' }

/** `publishedAt` es el valor del campo de fecha y hora (hora local, sin zona); vacío si no hay fecha. */
type Draft = { id?: string; title: string; type: ContentType; status: ContentStatus; location: string; body: string; publishedAt: string }
const blank: Draft = { title: '', type: 'Informativo', status: 'Borrador', location: locations[0], body: '', publishedAt: '' }

const toFieldValue = (iso?: string | null) => (iso ? fmt(iso, "yyyy-MM-dd'T'HH:mm") : '')
/** HU-04: publicado con fecha futura: el portal no lo muestra hasta ese momento. */
const isScheduled = (c: ContentItem) => c.status === 'Publicado' && !!c.publishedAt && new Date(c.publishedAt) > new Date()

/** RF04: gestión de contenidos del portal sin tocar código. */
export default function ContentsAdminPage() {
  const [text, setText] = useState('')
  const [type, setType] = useState<ContentType | 'todos'>('todos')
  const [status, setStatus] = useState<ContentStatus | 'todos'>('todos')
  const [draft, setDraft] = useState<Draft | null>(null)
  const [touched, setTouched] = useState(false)
  const [toDelete, setToDelete] = useState<ContentItem | null>(null)

  const query = useQuery({ queryKey: qk.contents, queryFn: () => services.content.listContents() })
  const save = useAction((d: Draft) => services.content.saveContent({ ...d, publishedAt: d.publishedAt ? new Date(d.publishedAt).toISOString() : null }), { success: 'Contenido guardado.', invalidate: ['contents', 'published'], onSuccess: () => setDraft(null) })
  const setVisibility = useAction((v: { id: string; status: ContentStatus }) => services.content.setContentStatus(v.id, v.status), { success: 'Estado actualizado.', invalidate: ['contents', 'published'] })
  const move = useAction((v: { id: string; direction: 'up' | 'down' }) => services.content.moveContent(v.id, v.direction), { invalidate: ['contents', 'published'] })
  const remove = useAction((id: string) => services.content.removeContent(id), { success: 'Contenido eliminado.', invalidate: ['contents', 'published'], onSuccess: () => setToDelete(null) })

  const rows = useMemo(
    () => (query.data ?? []).filter((c) => (type === 'todos' || c.type === type) && (status === 'todos' || c.status === status) && (!text || `${c.title} ${c.location}`.toLowerCase().includes(text.toLowerCase()))),
    [query.data, text, type, status],
  )
  const filtering = !!text || type !== 'todos' || status !== 'todos'
  const titleError = touched && (!draft?.title.trim() || draft.title.length > 90) ? 'El título es obligatorio (máximo 90 caracteres).' : undefined
  const submit = () => {
    if (!draft) return
    if (!draft.title.trim() || draft.title.length > 90) return setTouched(true)
    save.mutate(draft)
  }
  const open = (d: Draft) => { setTouched(false); setDraft(d) }

  return (
    <>
      <PageHeader title="Gestión de contenidos" description="Administra los servicios, avisos y contenidos informativos que se muestran en el portal de la Biblioteca." actions={<Button icon="plus" onClick={() => open(blank)}>Crear contenido</Button>} />
      <Card className="mb-4 grid gap-3 sm:grid-cols-3">
        <label className="relative">
          <span className="sr-only">Buscar contenido</span>
          <Icon name="search" size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" />
          <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Buscar por título o sección…" className="pl-9" />
        </label>
        <label><span className="sr-only">Tipo</span><Select value={type} onChange={(e) => setType(e.target.value as ContentType | 'todos')}><option value="todos">Tipo: todos</option>{types.map((t) => <option key={t}>{t}</option>)}</Select></label>
        <label><span className="sr-only">Estado</span><Select value={status} onChange={(e) => setStatus(e.target.value as ContentStatus | 'todos')}><option value="todos">Estado: todos</option>{statuses.map((t) => <option key={t}>{t}</option>)}</Select></label>
      </Card>

      <p className="mb-2 text-xs text-ink-soft">Usa las flechas para organizar el orden de los contenidos (se desactivan al filtrar). Los contenidos <strong>Publicados</strong> de tipo Aviso se muestran en la portada.</p>
      <Card padded={false} className="p-2 sm:p-4">
        <QueryBoundary query={query}>
          {(all) => rows.length === 0 && all.length === 0 ? (
            <div className="space-y-4 p-2">
              <p className="rounded-xl bg-brand-50 p-3 text-sm text-brand-900">
                <strong>Aún no hay contenidos.</strong> Así se verán cuando crees los primeros (ejemplo ilustrativo). Usa “Crear contenido” para empezar.
              </p>
              <ul className="divide-y divide-line opacity-70" aria-label="Ejemplo de contenidos">
                {exampleContents.map((c) => (
                  <li key={c.title} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="flex items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-tint text-brand-700"><Icon name={typeIcon[c.type]} size={16} /></span><div><p className="font-semibold">{c.title} <span className="text-xs font-normal text-ink-soft">(ejemplo)</span></p><p className="text-xs text-ink-soft">Ubicación: {c.location}</p></div></div>
                    <div className="flex items-center gap-3 text-sm"><span>{c.type}</span><StatusBadge status={c.status} /></div>
                  </li>
                ))}
              </ul>
            </div>
          ) : rows.length === 0 ? <EmptyState icon="file-text" title="Sin contenidos" description="Ajusta los filtros o crea un contenido nuevo." /> : (
            <DataTable
              caption="Contenidos del portal"
              rows={rows}
              rowKey={(c) => c.id}
              columns={[
                { header: 'Título', cell: (c) => <div className="flex items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-tint text-brand-700"><Icon name={typeIcon[c.type]} size={16} /></span><div><p className="font-semibold">{c.title}</p><p className="text-xs text-ink-soft">Ubicación: {c.location}</p></div></div> },
                { header: 'Tipo', cell: (c) => c.type },
                { header: 'Visibilidad', cell: (c) => isScheduled(c) ? <><StatusBadge status="Programado" tone="blue" /><p className="mt-1 text-xs text-ink-soft">{fmtDateTime(c.publishedAt!)}</p></> : <StatusBadge status={c.status} /> },
                { header: 'Actualizado', cell: (c) => fmtShort(c.updatedAt) },
                {
                  header: 'Acciones',
                  hideLabelOnMobile: true,
                  cell: (c) => (
                    <div className="flex flex-wrap gap-1.5">
                      <span className="flex">
                        <button type="button" aria-label={`Subir ${c.title}`} disabled={filtering || rows[0]?.id === c.id} onClick={() => move.mutate({ id: c.id, direction: 'up' })} className="grid size-8 place-items-center rounded-lg hover:bg-tint disabled:opacity-30"><Icon name="chevron-up" size={16} /></button>
                        <button type="button" aria-label={`Bajar ${c.title}`} disabled={filtering || rows[rows.length - 1]?.id === c.id} onClick={() => move.mutate({ id: c.id, direction: 'down' })} className="grid size-8 place-items-center rounded-lg hover:bg-tint disabled:opacity-30"><Icon name="chevron-down" size={16} /></button>
                      </span>
                      <Button size="sm" variant="soft" icon="pencil" onClick={() => open({ id: c.id, title: c.title, type: c.type, status: c.status, location: c.location, body: c.body, publishedAt: toFieldValue(c.publishedAt) })}>Editar</Button>
                      {c.status === 'Publicado'
                        ? <Button size="sm" variant="ghost" icon="eye-off" onClick={() => setVisibility.mutate({ id: c.id, status: 'Oculto' })}>Ocultar</Button>
                        : <Button size="sm" variant="ghost" icon="eye" onClick={() => setVisibility.mutate({ id: c.id, status: 'Publicado' })}>Publicar</Button>}
                      <Button size="sm" variant="dangerSoft" icon="trash" onClick={() => setToDelete(c)}>Eliminar</Button>
                    </div>
                  ),
                },
              ]}
            />
          )}
        </QueryBoundary>
      </Card>

      <Modal open={!!draft} title={draft?.id ? 'Editar contenido' : 'Crear contenido'} description="Configura la información visible para los usuarios sin modificar el código fuente." onClose={() => setDraft(null)} footer={<><Button variant="ghost" onClick={() => setDraft(null)}>Cancelar</Button><Button icon="check" loading={save.isPending} onClick={submit}>Guardar cambios</Button></>}>
        {draft && (
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Título del contenido" required error={titleError} hint={`${draft.title.length}/90 caracteres`} className="sm:col-span-2">{(p) => <Input {...p} maxLength={100} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} invalid={p['aria-invalid']} />}</FormField>
            <FormField label="Tipo de contenido">{(p) => <Select {...p} value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value as ContentType })}>{types.map((t) => <option key={t}>{t}</option>)}</Select>}</FormField>
            <FormField label="Estado de visualización">{(p) => <Select {...p} value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as ContentStatus })}>{statuses.map((t) => <option key={t}>{t}</option>)}</Select>}</FormField>
            <FormField label="Ubicación en el portal" className="sm:col-span-2">{(p) => <Select {...p} value={draft.location} onChange={(e) => setDraft({ ...draft, location: e.target.value })}>{locations.map((t) => <option key={t}>{t}</option>)}</Select>}</FormField>
            <FormField label="Fecha y hora de publicación (opcional)" hint="Vacía: se publica de inmediato. Con una fecha futura, el contenido publicado aparece en el portal desde ese momento." className="sm:col-span-2">{(p) => <Input {...p} type="datetime-local" value={draft.publishedAt} onChange={(e) => setDraft({ ...draft, publishedAt: e.target.value })} />}</FormField>
            <FormField label="Cuerpo del contenido" className="sm:col-span-2">{(p) => <Textarea {...p} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} />}</FormField>
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!toDelete} title="¿Eliminar contenido?" message={toDelete ? `“${toDelete.title}” se eliminará definitivamente.` : undefined} confirmLabel="Eliminar" tone="danger" loading={remove.isPending} onCancel={() => setToDelete(null)} onConfirm={() => toDelete && remove.mutate(toDelete.id)} />
    </>
  )
}
