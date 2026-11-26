import { useMemo, useRef, useState } from 'react'
import type { GuideDraft, LibraryGuide } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { DataTable } from '@/components/ui/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { ListToolbar } from '@/components/ui/ListToolbar'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { FormField, Input, Select, Textarea } from '@/components/ui/FormField'
import { campuses, campusLabel } from '@/config/academics'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { fmtDateTime } from '@/utils/dates'

const MAX_PDF = 10 * 1024 * 1024
type Draft = GuideDraft & { current?: LibraryGuide['file'] }
const blank: Draft = { title: '', description: '', body: '', link: '', campus: '', published: false }

const kindOf = (g: LibraryGuide) => (g.file ? 'PDF' : g.link ? 'Enlace' : 'Escrita')
const sizeLabel = (bytes: number) => (bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`)

/** HU-29: guías de la biblioteca, escritas, con un enlace o con un PDF (permiso `portal.manage_content`). */
export default function GuidesAdminPage() {
  const [draft, setDraft] = useState<Draft | null>(null)
  const [touched, setTouched] = useState(false)
  const [fileError, setFileError] = useState('')
  const [search, setSearch] = useState('')
  const [toDelete, setToDelete] = useState<LibraryGuide | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const query = useQuery({ queryKey: ['guides', 'manage'], queryFn: () => services.content.listManagedGuides() })
  const close = () => { setDraft(null); setFileError('') }
  const save = useAction((d: Draft) => services.content.saveGuide(d), { success: 'Guía guardada.', invalidate: ['guides'], onSuccess: close })
  const remove = useAction((id: string) => services.content.removeGuide(id), { success: 'Guía eliminada.', invalidate: ['guides'], onSuccess: () => { setToDelete(null); close() } })

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (query.data ?? []).filter((g) => !q || `${g.title} ${g.description}`.toLowerCase().includes(q))
  }, [query.data, search])

  const hasPdf = !!draft && (draft.file instanceof File || (draft.file === undefined && !!draft.current))
  const empty = !!draft && !draft.body.trim() && !draft.link.trim() && !hasPdf
  const titleError = draft && touched && draft.title.trim().length < 3 ? 'Escribe el título (mínimo 3 caracteres).' : undefined
  const linkError = draft && touched && draft.link.trim() && !/^https?:\/\/\S+$/i.test(draft.link.trim()) ? 'Escribe un enlace que empiece por http:// o https://.' : undefined
  const submit = () => {
    if (!draft) return
    setTouched(true)
    if (draft.title.trim().length < 3 || empty || (draft.link.trim() && !/^https?:\/\/\S+$/i.test(draft.link.trim()))) return
    save.mutate(draft)
  }
  const pick = (file?: File) => {
    if (!file || !draft) return
    if (file.type !== 'application/pdf') return setFileError('El archivo debe ser un PDF.')
    if (file.size > MAX_PDF) return setFileError('El PDF no puede pesar más de 10 MB.')
    setFileError('')
    setDraft({ ...draft, file })
  }
  const set = (patch: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...patch } : d))

  return (
    <>
      <PageHeader
        title="Guías de la biblioteca"
        description="Guías para la comunidad: escritas aquí, con un enlace o con un PDF. Solo las publicadas aparecen en Recursos y en la aplicación."
        actions={<Button icon="plus" onClick={() => { setTouched(false); setDraft(blank) }}>Crear guía</Button>}
      />
      <Card padded={false} className="p-2 sm:p-4">
        <ListToolbar search={search} onSearch={setSearch} placeholder="Buscar por título o descripción…" />
        <QueryBoundary query={query}>
          {() =>
            rows.length === 0 ? (
              <EmptyState icon="book-open" title="Sin guías" description={query.data?.length ? 'Ninguna guía coincide con la búsqueda.' : 'Aún no hay guías. Crea la primera con «Crear guía».'} />
            ) : (
              <DataTable
                caption="Guías de la biblioteca"
                rows={rows}
                rowKey={(g) => g.id}
                onRowClick={(g) => { setTouched(false); setDraft({ id: g.id, title: g.title, description: g.description, body: g.body, link: g.link, campus: g.campus, published: g.published, current: g.file }) }}
                columns={[
                  { header: 'Guía', cell: (g) => <><p className="font-semibold">{g.title}</p><p className="text-xs text-ink-soft">{g.description}</p></> },
                  { header: 'Tipo', cell: (g) => kindOf(g) },
                  { header: 'Sede', cell: (g) => campusLabel(g.campus) || 'Todas' },
                  { header: 'Actualizada', cell: (g) => <span className="whitespace-nowrap text-sm">{fmtDateTime(g.updatedAt)}</span> },
                  { header: 'Estado', cell: (g) => <StatusBadge status={g.published ? 'Publicado' : 'Borrador'} /> },
                ]}
              />
            )
          }
        </QueryBoundary>
      </Card>

      <Modal
        open={!!draft}
        size="lg"
        title={draft?.id ? 'Editar guía' : 'Crear guía'}
        onClose={close}
        footer={
          <>
            {draft?.id && <Button variant="dangerSoft" icon="trash" onClick={() => setToDelete(query.data?.find((g) => g.id === draft.id) ?? null)}>Eliminar</Button>}
            <Button variant="ghost" onClick={close}>Cancelar</Button>
            <Button icon="check" loading={save.isPending} onClick={submit}>Guardar</Button>
          </>
        }
      >
        {draft && (
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Título" required error={titleError} className="sm:col-span-2">
              {(p) => <Input {...p} maxLength={200} value={draft.title} invalid={p['aria-invalid']} onChange={(e) => set({ title: e.target.value })} />}
            </FormField>
            <FormField label="Descripción" className="sm:col-span-2">
              {(p) => <Input {...p} maxLength={300} value={draft.description} onChange={(e) => set({ description: e.target.value })} placeholder="Para qué sirve la guía, en una línea" />}
            </FormField>
            <FormField label="Texto de la guía" hint="Para una guía escrita. Puede ir junto con un enlace o un PDF." className="sm:col-span-2">
              {(p) => <Textarea {...p} rows={5} value={draft.body} onChange={(e) => set({ body: e.target.value })} />}
            </FormField>
            <FormField label="Enlace" error={linkError}>
              {(p) => <Input {...p} type="url" value={draft.link} invalid={p['aria-invalid']} placeholder="https://…" onChange={(e) => set({ link: e.target.value })} />}
            </FormField>
            <FormField label="Sede">
              {(p) => (
                <Select {...p} value={draft.campus} onChange={(e) => set({ campus: e.target.value as Draft['campus'] })}>
                  <option value="">Todas las sedes</option>
                  {campuses.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </Select>
              )}
            </FormField>
            <div className="sm:col-span-2">
              <p className="mb-1.5 text-sm font-semibold">PDF <span className="font-normal text-ink-soft">(opcional, hasta 10 MB)</span></p>
              <div className="flex flex-wrap items-center gap-3 rounded-xl border-2 border-dashed border-line p-3 text-sm">
                {draft.file instanceof File ? (
                  <span className="font-semibold">{draft.file.name} · {sizeLabel(draft.file.size)}</span>
                ) : draft.file === undefined && draft.current ? (
                  <a href={draft.current.url} target="_blank" rel="noreferrer" className="font-semibold text-brand-700 underline">{draft.current.name} · {sizeLabel(draft.current.size)}</a>
                ) : (
                  <span className="text-ink-soft">Sin PDF</span>
                )}
                <Button size="sm" variant="soft" icon="upload" onClick={() => input.current?.click()}>{hasPdf ? 'Cambiar PDF' : 'Subir PDF'}</Button>
                {hasPdf && <Button size="sm" variant="dangerSoft" icon="trash" onClick={() => set({ file: draft.current ? null : undefined })}>Quitar</Button>}
                <input ref={input} type="file" accept="application/pdf" className="sr-only" tabIndex={-1} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
              </div>
              {fileError && <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">{fileError}</p>}
            </div>
            {touched && empty && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800 sm:col-span-2">La guía necesita al menos el texto, un enlace o un PDF.</p>}
            <label className="flex gap-3 rounded-xl bg-tint p-3 text-sm sm:col-span-2">
              <input type="checkbox" className="mt-0.5 size-5 accent-brand-700" checked={draft.published} onChange={(e) => set({ published: e.target.checked })} />
              <span><strong>Publicada</strong>: la ve la comunidad en Recursos y en la aplicación.</span>
            </label>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        title="¿Eliminar esta guía?"
        message={toDelete ? `Se eliminará «${toDelete.title}»${toDelete.file ? ' con su PDF' : ''}. Esta acción no se puede deshacer.` : undefined}
        confirmLabel="Sí, eliminar"
        tone="danger"
        loading={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete.id)}
        onCancel={() => setToDelete(null)}
      />
    </>
  )
}
