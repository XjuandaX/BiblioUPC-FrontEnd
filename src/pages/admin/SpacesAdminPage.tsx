import { useState } from 'react'
import type { Space, SpaceStatus } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { QueryBoundary } from '@/components/ui/States'
import { Modal } from '@/components/ui/Modal'
import { FormField, Input, Select, Textarea } from '@/components/ui/FormField'
import { SpacePhoto } from '@/components/domain/SpaceCard'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { fmtTime } from '@/utils/dates'

const kinds = ['Sala de estudio', 'Sala de reuniones', 'Sala multimedia', 'Cubículo', 'Laboratorio']
const statuses: SpaceStatus[] = ['Activo', 'Inactivo', 'En mantenimiento']
type Draft = Partial<Space> & { name: string; features: string[] }
const blank: Draft = { name: '', kind: kinds[0], description: '', capacity: 10, minCapacity: 1, photo: '', openTime: '08:00', closeTime: '20:00', status: 'Activo', features: [], floor: 'Piso 1' }

/** RF16: catálogo de espacios editable sin tocar código. */
export default function SpacesAdminPage() {
  const [draft, setDraft] = useState<Draft | null>(null)
  const [features, setFeatures] = useState('')
  const [touched, setTouched] = useState(false)
  const query = useQuery({ queryKey: qk.spaces, queryFn: () => services.spaces.list() })
  const save = useAction((d: Draft) => services.spaces.save(d), { success: 'Espacio guardado.', invalidate: ['spaces', 'week', 'month'], onSuccess: () => setDraft(null) })

  const open = (s: Draft) => { setTouched(false); setFeatures(s.features.join(', ')); setDraft(s) }
  const errors = {
    name: touched && !draft?.name.trim() ? 'El nombre es obligatorio.' : undefined,
    capacity: touched && draft && (Number(draft.capacity) < Number(draft.minCapacity) || Number(draft.capacity) < 1) ? 'La capacidad debe ser mayor o igual al mínimo.' : undefined,
    hours: touched && draft && (draft.closeTime ?? '') <= (draft.openTime ?? '') ? 'El cierre debe ser posterior a la apertura.' : undefined,
  }
  const submit = () => {
    if (!draft) return
    if (!draft.name.trim() || errors.capacity || (draft.closeTime ?? '') <= (draft.openTime ?? '') || Number(draft.capacity) < Number(draft.minCapacity)) return setTouched(true)
    save.mutate({ ...draft, features: features.split(',').map((f) => f.trim()).filter(Boolean) })
  }

  return (
    <>
      <PageHeader title="Catálogo de espacios" description="Administra los espacios disponibles para reserva. Los espacios de este catálogo son datos de demostración." actions={<Button icon="plus" onClick={() => open(blank)}>Nuevo espacio</Button>} />
      <QueryBoundary query={query}>
        {(list) => (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((s) => (
              <article key={s.id} className="overflow-hidden rounded-2xl border border-line/70 bg-white">
                <SpacePhoto space={s} className="h-32 w-full" />
                <div className="space-y-2 p-5">
                  <div className="flex items-start justify-between gap-2"><h2 className="font-bold leading-tight">{s.name}</h2><StatusBadge status={s.status} /></div>
                  <p className="text-sm text-ink-soft">{s.description}</p>
                  <p className="text-xs font-semibold text-ink-soft">{s.kind} · {s.floor} · {s.minCapacity}–{s.capacity} pers. · {fmtTime(s.openTime)} – {fmtTime(s.closeTime)}</p>
                  <Button size="sm" variant="soft" icon="pencil" onClick={() => open(s)}>Editar</Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </QueryBoundary>

      <Modal open={!!draft} size="lg" title={draft?.id ? 'Editar espacio' : 'Nuevo espacio'} onClose={() => setDraft(null)} footer={<><Button variant="ghost" onClick={() => setDraft(null)}>Cancelar</Button><Button icon="check" loading={save.isPending} onClick={submit}>Guardar</Button></>}>
        {draft && (
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Nombre" required error={errors.name} className="sm:col-span-2">{(p) => <Input {...p} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} invalid={p['aria-invalid']} />}</FormField>
            <FormField label="Tipo">{(p) => <Select {...p} value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value })}>{kinds.map((k) => <option key={k}>{k}</option>)}</Select>}</FormField>
            <FormField label="Piso / ubicación">{(p) => <Input {...p} value={draft.floor} onChange={(e) => setDraft({ ...draft, floor: e.target.value })} />}</FormField>
            <FormField label="Descripción" className="sm:col-span-2">{(p) => <Textarea {...p} rows={2} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />}</FormField>
            <FormField label="Capacidad mínima">{(p) => <Input {...p} type="number" min={1} value={draft.minCapacity} onChange={(e) => setDraft({ ...draft, minCapacity: Number(e.target.value) })} />}</FormField>
            <FormField label="Capacidad máxima" error={errors.capacity}>{(p) => <Input {...p} type="number" min={1} value={draft.capacity} onChange={(e) => setDraft({ ...draft, capacity: Number(e.target.value) })} invalid={p['aria-invalid']} />}</FormField>
            <FormField label="Apertura">{(p) => <Input {...p} type="time" value={draft.openTime} onChange={(e) => setDraft({ ...draft, openTime: e.target.value })} />}</FormField>
            <FormField label="Cierre" error={errors.hours}>{(p) => <Input {...p} type="time" value={draft.closeTime} onChange={(e) => setDraft({ ...draft, closeTime: e.target.value })} invalid={p['aria-invalid']} />}</FormField>
            <FormField label="Estado">{(p) => <Select {...p} value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as SpaceStatus })}>{statuses.map((s) => <option key={s}>{s}</option>)}</Select>}</FormField>
            <FormField label="Fotografía (URL)" hint="Opcional; se podrá subir un archivo con el backend.">{(p) => <Input {...p} value={draft.photo} onChange={(e) => setDraft({ ...draft, photo: e.target.value })} placeholder="https://…" />}</FormField>
            <FormField label="Características" hint="Separadas por coma" className="sm:col-span-2">{(p) => <Input {...p} value={features} onChange={(e) => setFeatures(e.target.value)} placeholder="Pizarra acrílica, Tomas de red" />}</FormField>
          </div>
        )}
      </Modal>
    </>
  )
}
