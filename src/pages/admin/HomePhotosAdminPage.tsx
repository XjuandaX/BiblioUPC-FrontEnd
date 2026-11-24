import { useState } from 'react'
import type { HomePhoto, HomePhotoDraft } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { SafeImage } from '@/components/ui/SafeImage'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { FormField, Input } from '@/components/ui/FormField'
import { PhotoField } from '@/components/domain/PhotoField'
import { useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'

const MAX_PUBLISHED = 5
const blank: HomePhotoDraft = { image: '', description: '', published: true }

/**
 * #290: fotos del carrusel de Inicio (permiso `portal.manage_home_photos`). Máximo 5 publicadas, en el orden de la
 * lista. Sin fotos publicadas, Inicio usa las imágenes institucionales de siempre.
 */
export default function HomePhotosAdminPage() {
  const [draft, setDraft] = useState<HomePhotoDraft | null>(null)
  const [touched, setTouched] = useState(false)
  const [toDelete, setToDelete] = useState<HomePhoto | null>(null)
  const query = useQuery({ queryKey: ['homePhotos', 'manage'], queryFn: () => services.content.listManagedHomePhotos() })
  const list = query.data ?? []
  const published = list.filter((p) => p.published).length

  const save = useAction((d: HomePhotoDraft) => services.content.saveHomePhoto(d), { success: 'Foto guardada.', invalidate: ['homePhotos'], onSuccess: () => setDraft(null) })
  const remove = useAction((id: string) => services.content.removeHomePhoto(id), { success: 'Foto eliminada.', invalidate: ['homePhotos'], onSuccess: () => setToDelete(null) })
  const toggle = useAction((p: HomePhoto) => services.content.saveHomePhoto({ id: p.id, image: '', description: p.description, published: !p.published }), {
    success: (p) => (p.published ? 'La foto ya se ve en Inicio.' : 'La foto se ocultó de Inicio.'),
    invalidate: ['homePhotos'],
  })
  const move = useAction((v: { index: number; dir: -1 | 1 }) => {
    const ids = list.map((p) => p.id)
    const j = v.index + v.dir
    ;[ids[v.index], ids[j]] = [ids[j], ids[v.index]]
    return services.content.reorderHomePhotos(ids)
  }, { invalidate: ['homePhotos'] })

  const imageError = draft && touched && !draft.id && !draft.image ? 'Sube la imagen.' : undefined
  const descError = draft && touched && !draft.description.trim() ? 'Describe la foto: la lee el lector de pantalla.' : undefined
  const submit = () => {
    if (!draft) return
    setTouched(true)
    if ((!draft.id && !draft.image) || !draft.description.trim()) return
    save.mutate(draft)
  }

  return (
    <>
      <PageHeader
        title="Fotos de Inicio"
        description={`Las imágenes del carrusel de la portada. Se publican hasta ${MAX_PUBLISHED} y se muestran en el orden de esta lista. Sin fotos publicadas, Inicio muestra las imágenes institucionales.`}
        actions={<Button icon="plus" onClick={() => { setTouched(false); setDraft(blank) }}>Agregar foto</Button>}
      />
      <p className="mb-4 text-sm font-semibold text-ink-soft">{published} de {MAX_PUBLISHED} publicadas</p>
      <QueryBoundary query={query}>
        {() =>
          list.length === 0 ? (
            <Card><EmptyState icon="image" title="Sin fotos" description="Agrega la primera con «Agregar foto». Mientras tanto, Inicio usa las imágenes institucionales." /></Card>
          ) : (
            <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {list.map((p, i) => (
                <li key={p.id}>
                  <Card padded={false} className="overflow-hidden">
                    <SafeImage
                      src={p.image}
                      alt={p.description}
                      className="aspect-[16/9] w-full object-cover"
                      fallback={
                        <div className="grid aspect-[16/9] w-full place-items-center bg-amber-50 p-4 text-center text-sm text-amber-900">
                          <span><Icon name="alert-triangle" className="mx-auto mb-1" />La imagen no se encuentra en el servidor. Vuelve a subirla con el lápiz.</span>
                        </div>
                      }
                    />
                    <div className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm">{p.description}</p>
                        <StatusBadge status={p.published ? 'Publicado' : 'Oculto'} />
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button size="sm" variant="ghost" icon="chevron-left" aria-label="Mover antes" disabled={i === 0 || move.isPending} onClick={() => move.mutate({ index: i, dir: -1 })} />
                        <span className="text-xs font-bold text-ink-soft">#{i + 1}</span>
                        <Button size="sm" variant="ghost" icon="chevron-right" aria-label="Mover después" disabled={i === list.length - 1 || move.isPending} onClick={() => move.mutate({ index: i, dir: 1 })} />
                        <span className="flex-1" />
                        <Button size="sm" variant="soft" icon={p.published ? 'eye-off' : 'eye'} loading={toggle.isPending && toggle.variables?.id === p.id} disabled={!p.published && published >= MAX_PUBLISHED} onClick={() => toggle.mutate(p)}>{p.published ? 'Ocultar' : 'Publicar'}</Button>
                        <Button size="sm" variant="ghost" icon="pencil" aria-label="Editar" onClick={() => { setTouched(false); setDraft({ id: p.id, image: '', description: p.description, published: p.published }) }} />
                        <Button size="sm" variant="dangerSoft" icon="trash" aria-label="Eliminar" onClick={() => setToDelete(p)} />
                      </div>
                    </div>
                  </Card>
                </li>
              ))}
            </ol>
          )
        }
      </QueryBoundary>
      {published >= MAX_PUBLISHED && (
        <p className="mt-4 flex gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900"><Icon name="info" size={16} className="mt-0.5 shrink-0" />Ya hay {MAX_PUBLISHED} fotos publicadas: oculta una para publicar otra.</p>
      )}

      <Modal
        open={!!draft}
        title={draft?.id ? 'Editar foto' : 'Agregar foto'}
        onClose={() => setDraft(null)}
        footer={<><Button variant="ghost" onClick={() => setDraft(null)}>Cancelar</Button><Button icon="check" loading={save.isPending} onClick={submit}>Guardar</Button></>}
      >
        {draft && (
          <div className="grid gap-4">
            <PhotoField
              label={draft.id ? 'Imagen nueva (opcional)' : 'Imagen'}
              required={!draft.id}
              hint="JPG, PNG o WEBP. Se ve mejor horizontal."
              value={draft.image || (draft.id ? list.find((p) => p.id === draft.id)?.image : '')}
              onChange={(image) => setDraft({ ...draft, image })}
              error={imageError}
              noun="imagen"
            />
            {imageError && <p role="alert" className="-mt-2 text-xs font-medium text-red-600">{imageError}</p>}
            <FormField label="Descripción" required hint="Qué se ve en la foto. La lee el lector de pantalla." error={descError}>
              {(p) => <Input {...p} maxLength={255} value={draft.description} invalid={p['aria-invalid']} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder="Ej.: Sala de lectura del segundo piso" />}
            </FormField>
            <label className="flex gap-3 rounded-xl bg-tint p-3 text-sm">
              <input type="checkbox" className="mt-0.5 size-5 accent-brand-700" checked={draft.published} onChange={(e) => setDraft({ ...draft, published: e.target.checked })} />
              <span><strong>Publicada</strong>: aparece en el carrusel de Inicio (máximo {MAX_PUBLISHED}).</span>
            </label>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        title="¿Eliminar esta foto?"
        message="Se quita del carrusel y se borra la imagen. Esta acción no se puede deshacer."
        confirmLabel="Sí, eliminar"
        tone="danger"
        loading={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete.id)}
        onCancel={() => setToDelete(null)}
      />
    </>
  )
}
