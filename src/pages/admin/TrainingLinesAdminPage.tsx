import { useMemo, useState } from 'react'
import type { Modality, TrainingLine } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { DataTable } from '@/components/ui/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { ListToolbar, FilterSelect } from '@/components/ui/ListToolbar'
import { Modal } from '@/components/ui/Modal'
import { FormField, Input, Select, Textarea } from '@/components/ui/FormField'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'

const modalities: Modality[] = ['Presencial', 'Virtual']
type Draft = Partial<TrainingLine> & { name: string }
const blank: Draft = { name: '', description: '', durationHours: 2, modality: 'Presencial' }

/** RF09: líneas de formación. Clic en una línea para editarla, activarla o desactivarla. */
export default function TrainingLinesAdminPage() {
  const [draft, setDraft] = useState<Draft | null>(null)
  const [touched, setTouched] = useState(false)
  const [search, setSearch] = useState('')
  const [state, setState] = useState('todas')
  const query = useQuery({ queryKey: qk.trainingLines(false), queryFn: () => services.training.listLines() })
  const save = useAction((d: Draft) => services.training.saveLine(d), { success: 'Línea guardada.', invalidate: ['trainingLines'], onSuccess: () => setDraft(null) })
  const toggle = useAction((l: Draft) => services.training.setLineActive(l.id!, !l.active), {
    success: 'Estado actualizado.',
    invalidate: ['trainingLines'],
    onSuccess: (l) => setDraft((d) => (d ? { ...d, active: l.active } : d)),
  })

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (query.data ?? []).filter((l) => (state === 'todas' || (state === 'activas') === l.active) && (!q || `${l.name} ${l.description} ${l.modality}`.toLowerCase().includes(q)))
  }, [query.data, search, state])

  const submit = () => {
    if (!draft) return
    if (draft.name.trim().length < 3) return setTouched(true)
    save.mutate(draft)
  }

  return (
    <>
      <PageHeader title="Líneas de formación" description="Define las líneas disponibles para las capacitaciones. Haz clic en una línea para editarla o activarla/desactivarla." actions={<Button icon="plus" onClick={() => { setTouched(false); setDraft(blank) }}>Crear línea</Button>} />
      <Card padded={false} className="p-2 sm:p-4">
        <ListToolbar search={search} onSearch={setSearch} placeholder="Buscar por nombre, descripción o modalidad…">
          <FilterSelect label="Estado" value={state} onChange={setState} options={[{ value: 'todas', label: 'Estado: todas' }, { value: 'activas', label: 'Activas' }, { value: 'inactivas', label: 'Inactivas' }]} />
        </ListToolbar>
        <QueryBoundary query={query}>
          {() =>
            rows.length === 0 ? (
              <EmptyState icon="book-open" title="Sin líneas" description="No hay líneas con ese estado o búsqueda." />
            ) : (
              <DataTable
                caption="Líneas de formación"
                rows={rows}
                rowKey={(l) => l.id}
                onRowClick={(l) => { setTouched(false); setDraft(l) }}
                columns={[
                  { header: 'Nombre', cell: (l) => <><p className="font-semibold">{l.name}</p><p className="text-xs text-ink-soft">{l.description}</p></> },
                  { header: 'Duración', cell: (l) => `${l.durationHours} h` },
                  { header: 'Modalidad', cell: (l) => l.modality },
                  { header: 'Estado', cell: (l) => <StatusBadge status={l.active ? 'Activa' : 'Inactiva'} /> },
                ]}
              />
            )
          }
        </QueryBoundary>
      </Card>

      <Modal
        open={!!draft}
        title={draft?.id ? 'Gestionar línea' : 'Crear línea'}
        onClose={() => setDraft(null)}
        footer={
          <>
            {draft?.id && (
              <Button variant={draft.active ? 'dangerSoft' : 'soft'} loading={toggle.isPending} onClick={() => toggle.mutate(draft)}>{draft.active ? 'Desactivar' : 'Activar'}</Button>
            )}
            <Button variant="ghost" onClick={() => setDraft(null)}>Cancelar</Button>
            <Button icon="check" loading={save.isPending} onClick={submit}>Guardar</Button>
          </>
        }
      >
        {draft && (
          <div className="grid gap-4 sm:grid-cols-2">
            {draft.id && <div className="sm:col-span-2"><StatusBadge status={draft.active ? 'Activa' : 'Inactiva'} /></div>}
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
