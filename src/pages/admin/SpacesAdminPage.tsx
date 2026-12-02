import { useState } from 'react'
import type { Space, SpaceStatus } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { FormField, Input, Select, Textarea } from '@/components/ui/FormField'
import { SpacePhoto } from '@/components/domain/SpaceCard'
import { PhotoField } from '@/components/domain/PhotoField'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { fmtTime } from '@/utils/dates'
import { SPACE_DESCRIPTION_MAX, SPACE_DESCRIPTION_MIN, spaceKinds, spaceLocations } from '@/config/spaces'

const statuses: SpaceStatus[] = ['Activo', 'Inactivo', 'En mantenimiento']
type Draft = Partial<Space> & { name: string }
const blank: Draft = { name: '', kind: spaceKinds[0], location: spaceLocations[0], description: '', capacity: 10, photo: '', openTime: '08:00', closeTime: '18:00', status: 'Activo' }

/** RF16: catálogo de espacios editable sin tocar código (nombre, tipo, ubicación, descripción, capacidad, horario, estado y foto). */
export default function SpacesAdminPage() {
  const [draft, setDraft] = useState<Draft | null>(null)
  const [touched, setTouched] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const query = useQuery({ queryKey: qk.spaces, queryFn: () => services.spaces.list() })
  const save = useAction((d: Draft) => services.spaces.save(d), { success: 'Espacio guardado.', invalidate: ['spaces', 'week', 'month'], onSuccess: () => setDraft(null) })
  const remove = useAction((id: string) => services.spaces.remove(id), {
    success: 'Espacio eliminado.',
    invalidate: ['spaces', 'week', 'month'],
    onSuccess: () => { setConfirmDelete(false); setDraft(null) },
    onError: () => setConfirmDelete(false),
  })

  // Un espacio sin tipo o ubicación definidos propone el primero de la lista: lo que se ve es lo que se guarda.
  const open = (s: Draft) => { setTouched(false); setDraft({ ...s, kind: spaceKinds.includes(s.kind ?? '') ? s.kind : spaceKinds[0], location: s.location || spaceLocations[0] }) }
  const description = draft?.description?.trim() ?? ''
  const invalid = {
    name: !draft?.name.trim() ? 'El nombre es obligatorio.' : undefined,
    description: description.length < SPACE_DESCRIPTION_MIN ? `La descripción debe tener al menos ${SPACE_DESCRIPTION_MIN} caracteres.` : description.length > SPACE_DESCRIPTION_MAX ? `La descripción no puede superar ${SPACE_DESCRIPTION_MAX} caracteres.` : undefined,
    capacity: !Number.isInteger(Number(draft?.capacity)) || Number(draft?.capacity) < 1 ? 'La capacidad debe ser de al menos 1 persona.' : undefined,
    hours: (draft?.closeTime ?? '') <= (draft?.openTime ?? '') ? 'El cierre debe ser posterior a la apertura.' : undefined,
  }
  const errors: Partial<typeof invalid> = touched ? invalid : {}
  const submit = () => {
    if (!draft) return
    if (Object.values(invalid).some(Boolean)) return setTouched(true)
    save.mutate({ ...draft, name: draft.name.trim(), description, capacity: Number(draft.capacity) })
  }

  return (
    <>
      <PageHeader title="Catálogo de espacios" description="Administra los espacios disponibles para reserva: datos, horario, estado y fotografía." actions={<Button icon="plus" onClick={() => open(blank)}>Nuevo espacio</Button>} />
      <QueryBoundary query={query}>
        {(list) => !list.length ? (
          <EmptyState icon="door-open" title="No hay espacios registrados" description="Crea el primer espacio con el botón «Nuevo espacio»." />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((s) => (
              <article key={s.id} className="flex flex-col overflow-hidden rounded-2xl border border-line/70 bg-white">
                <SpacePhoto space={s} className="h-32 w-full" />
                <div className="flex flex-1 flex-col gap-2 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-bold leading-tight">{s.name}</h2>
                      <p className="text-xs font-semibold text-brand-700">{s.kind}</p>
                    </div>
                    <StatusBadge status={s.status} />
                  </div>
                  <p className="text-sm text-ink-soft">{s.description}</p>
                  <div className="mt-auto flex items-end gap-4 pt-2">
                    <Button size="sm" variant="soft" icon="pencil" onClick={() => open(s)} className="shrink-0">Editar</Button>
                    <dl className="flex-1 space-y-0.5 text-xs text-ink-soft">
                      <div><dt className="sr-only">Ubicación</dt><dd className="font-semibold text-ink">{s.location || 'Espacio de la Biblioteca'}</dd></div>
                      <div className="flex gap-1"><dt>Capacidad:</dt><dd className="font-semibold">{s.capacity} personas</dd></div>
                      <div className="flex gap-1"><dt>Hora de apertura:</dt><dd className="font-semibold">{s.openTime ? fmtTime(s.openTime) : 'Sin configurar'}</dd></div>
                      <div className="flex gap-1"><dt>Hora de cierre:</dt><dd className="font-semibold">{s.closeTime ? fmtTime(s.closeTime) : 'Sin configurar'}</dd></div>
                    </dl>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </QueryBoundary>

      <Modal
        open={!!draft}
        size="lg"
        title={draft?.id ? 'Editar espacio' : 'Nuevo espacio'}
        onClose={() => setDraft(null)}
        footer={<>
          {draft?.id && <Button variant="dangerSoft" icon="trash" className="mr-auto" onClick={() => setConfirmDelete(true)}>Eliminar espacio</Button>}
          <Button variant="ghost" onClick={() => setDraft(null)}>Cancelar</Button>
          <Button icon="check" loading={save.isPending} onClick={submit}>Guardar</Button>
        </>}
      >
        {draft && (
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Nombre" required error={errors.name} className="sm:col-span-2">{(p) => <Input {...p} value={draft.name} maxLength={150} onChange={(e) => setDraft({ ...draft, name: e.target.value })} invalid={p['aria-invalid']} />}</FormField>
            <FormField label="Tipo">{(p) => <Select {...p} value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value })}>{spaceKinds.map((k) => <option key={k}>{k}</option>)}</Select>}</FormField>
            <FormField label="Ubicación">{(p) => <Select {...p} value={draft.location} onChange={(e) => setDraft({ ...draft, location: e.target.value })}>{spaceLocations.map((l) => <option key={l}>{l}</option>)}</Select>}</FormField>
            <FormField label="Descripción" required error={errors.description} hint={`${description.length}/${SPACE_DESCRIPTION_MAX} caracteres (mínimo ${SPACE_DESCRIPTION_MIN})`} className="sm:col-span-2">
              {(p) => <Textarea {...p} rows={3} maxLength={SPACE_DESCRIPTION_MAX} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} invalid={p['aria-invalid']} />}
            </FormField>
            <FormField label="Capacidad de referencia" required error={errors.capacity} hint="Personas. Es informativa: no limita las reservas.">{(p) => <Input {...p} type="number" min={1} step={1} value={draft.capacity} onChange={(e) => setDraft({ ...draft, capacity: Number(e.target.value) })} invalid={p['aria-invalid']} />}</FormField>
            <FormField label="Estado">{(p) => <Select {...p} value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as SpaceStatus })}>{statuses.map((s) => <option key={s}>{s}</option>)}</Select>}</FormField>
            <FormField label="Apertura">{(p) => <Input {...p} type="time" value={draft.openTime} onChange={(e) => setDraft({ ...draft, openTime: e.target.value })} />}</FormField>
            <FormField label="Cierre" error={errors.hours}>{(p) => <Input {...p} type="time" value={draft.closeTime} onChange={(e) => setDraft({ ...draft, closeTime: e.target.value })} invalid={p['aria-invalid']} />}</FormField>
            <p className="-mt-2 text-xs text-ink-soft sm:col-span-2">De lunes a viernes se respeta el cierre del mediodía (12:00 a 14:00); los sábados se atiende hasta las 12:00.</p>
            <div className="sm:col-span-2"><PhotoField label="Fotografía del espacio" value={draft.photo} onChange={(photo) => setDraft({ ...draft, photo })} /></div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={confirmDelete}
        title="Eliminar espacio"
        message={`¿Seguro que quieres eliminar «${draft?.name ?? ''}»? Esta acción no se puede deshacer. Si el espacio tiene reservas o bloqueos no se podrá eliminar: en ese caso cámbialo a Inactivo.`}
        confirmLabel="Sí, eliminar"
        tone="danger"
        loading={remove.isPending}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => draft?.id && remove.mutate(draft.id)}
      />
    </>
  )
}
