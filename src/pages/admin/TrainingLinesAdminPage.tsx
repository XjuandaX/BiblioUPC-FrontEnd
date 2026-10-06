import { useState } from 'react'
import type { Modality, TrainingLine } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { DataTable } from '@/components/ui/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { QueryBoundary } from '@/components/ui/States'
import { Modal } from '@/components/ui/Modal'
import { FormField, Input, Select, Textarea } from '@/components/ui/FormField'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'

const modalities: Modality[] = ['Presencial', 'Virtual', 'Híbrida']
type Draft = Partial<TrainingLine> & { name: string }
const blank: Draft = { name: '', description: '', durationHours: 2, modality: 'Presencial' }

/** RF09: crear, modificar, activar o desactivar líneas de formación. */
export default function TrainingLinesAdminPage() {
  const [draft, setDraft] = useState<Draft | null>(null)
  const [touched, setTouched] = useState(false)
  const query = useQuery({ queryKey: qk.trainingLines(false), queryFn: () => services.training.listLines() })
  const save = useAction((d: Draft) => services.training.saveLine(d), { success: 'Línea guardada.', invalidate: ['trainingLines'], onSuccess: () => setDraft(null) })
  const toggle = useAction((l: TrainingLine) => services.training.setLineActive(l.id, !l.active), { success: 'Estado actualizado.', invalidate: ['trainingLines'] })

  const submit = () => {
    if (!draft) return
    if (draft.name.trim().length < 3) return setTouched(true)
    save.mutate(draft)
  }

  return (
    <>
      <PageHeader title="Líneas de formación" description="Define las líneas disponibles para las capacitaciones que ofrece la Biblioteca." actions={<Button icon="plus" onClick={() => { setTouched(false); setDraft(blank) }}>Crear línea</Button>} />
      <Card padded={false} className="p-2 sm:p-4">
        <QueryBoundary query={query}>
          {(rows) => (
            <DataTable
              caption="Líneas de formación"
              rows={rows}
              rowKey={(l) => l.id}
              columns={[
                { header: 'Nombre', cell: (l) => <><p className="font-semibold">{l.name}</p><p className="text-xs text-ink-soft">{l.description}</p></> },
                { header: 'Duración', cell: (l) => `${l.durationHours} h` },
                { header: 'Modalidad', cell: (l) => l.modality },
                { header: 'Estado', cell: (l) => <StatusBadge status={l.active ? 'Activa' : 'Inactiva'} /> },
                {
                  header: 'Acciones',
                  hideLabelOnMobile: true,
                  cell: (l) => (
                    <div className="flex gap-1.5">
                      <Button size="sm" variant="soft" icon="pencil" onClick={() => { setTouched(false); setDraft(l) }}>Editar</Button>
                      <Button size="sm" variant={l.active ? 'ghost' : 'outline'} loading={toggle.isPending && toggle.variables?.id === l.id} onClick={() => toggle.mutate(l)}>{l.active ? 'Desactivar' : 'Activar'}</Button>
                    </div>
                  ),
                },
              ]}
            />
          )}
        </QueryBoundary>
      </Card>

      <Modal open={!!draft} title={draft?.id ? 'Editar línea' : 'Crear línea'} onClose={() => setDraft(null)} footer={<><Button variant="ghost" onClick={() => setDraft(null)}>Cancelar</Button><Button icon="check" loading={save.isPending} onClick={submit}>Guardar</Button></>}>
        {draft && (
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Nombre" required error={touched && draft.name.trim().length < 3 ? 'Escribe un nombre (mínimo 3 caracteres).' : undefined} className="sm:col-span-2">{(p) => <Input {...p} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} invalid={p['aria-invalid']} />}</FormField>
            <FormField label="Descripción" className="sm:col-span-2">{(p) => <Textarea {...p} value={draft.description ?? ''} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />}</FormField>
            <FormField label="Duración (horas)">{(p) => <Input {...p} type="number" min={1} value={draft.durationHours ?? 2} onChange={(e) => setDraft({ ...draft, durationHours: Number(e.target.value) })} />}</FormField>
            <FormField label="Modalidad">{(p) => <Select {...p} value={draft.modality} onChange={(e) => setDraft({ ...draft, modality: e.target.value as Modality })}>{modalities.map((m) => <option key={m}>{m}</option>)}</Select>}</FormField>
          </div>
        )}
      </Modal>
    </>
  )
}
