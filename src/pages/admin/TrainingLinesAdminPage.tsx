import { useMemo, useState } from 'react'
import type { TrainingLine } from '@/types'
import { ConfirmationRequired } from '@/services/contracts'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { DataTable } from '@/components/ui/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { ListToolbar, FilterSelect } from '@/components/ui/ListToolbar'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { FormField, Input, Textarea } from '@/components/ui/FormField'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'

type Draft = Partial<TrainingLine> & { name: string }
const blank: Draft = { name: '', description: '' }

/** RF09 / HU-09: líneas de formación. Clic en una línea para editarla, activarla o desactivarla. */
export default function TrainingLinesAdminPage() {
  const [draft, setDraft] = useState<Draft | null>(null)
  const [touched, setTouched] = useState(false)
  const [search, setSearch] = useState('')
  const [state, setState] = useState('todas')
  const [inUse, setInUse] = useState<{ line: Draft; message: string } | null>(null)
  const query = useQuery({ queryKey: qk.trainingLines(false), queryFn: () => services.training.listLines() })
  const save = useAction((d: Draft) => services.training.saveLine(d), { success: 'Línea guardada.', invalidate: ['trainingLines'], onSuccess: () => setDraft(null) })
  const toggle = useAction((v: { line: Draft; confirm?: boolean }) => services.training.setLineActive(v.line.id!, !v.line.active, v.confirm), {
    success: (l) => (l.active ? 'Línea activada: ya está disponible para solicitudes.' : 'Línea desactivada.'),
    invalidate: ['trainingLines'],
    onSuccess: (l) => {
      setInUse(null)
      setDraft((d) => (d ? { ...d, active: l.active } : d))
    },
    // HU-09, CA3: si tiene solicitudes activas se pide confirmación en lugar de mostrar un error.
    onError: (e, v) => {
      if (!(e instanceof ConfirmationRequired)) return false
      setInUse({ line: v.line, message: e.message })
      return true
    },
  })

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (query.data ?? []).filter((l) => (state === 'todas' || (state === 'activas') === l.active) && (!q || `${l.name} ${l.description}`.toLowerCase().includes(q)))
  }, [query.data, search, state])

  const submit = () => {
    if (!draft) return
    if (draft.name.trim().length < 3) return setTouched(true)
    save.mutate(draft)
  }

  return (
    <>
      <PageHeader title="Líneas de formación" description="Define las líneas disponibles para las capacitaciones. Solo las líneas activas aparecen en el formulario de solicitud." actions={<Button icon="plus" onClick={() => { setTouched(false); setDraft(blank) }}>Crear línea</Button>} />
      <Card padded={false} className="p-2 sm:p-4">
        <ListToolbar search={search} onSearch={setSearch} placeholder="Buscar por nombre o descripción…">
          <FilterSelect label="Estado" value={state} onChange={setState} options={[{ value: 'todas', label: 'Estado: todas' }, { value: 'activas', label: 'Activas' }, { value: 'inactivas', label: 'Inactivas' }]} />
        </ListToolbar>
        <QueryBoundary query={query}>
          {() =>
            rows.length === 0 ? (
              <EmptyState icon="book-open" title="Sin líneas" description={query.data?.length ? 'No hay líneas con ese estado o búsqueda.' : 'Aún no hay líneas de formación. Crea la primera con “Crear línea”.'} />
            ) : (
              <DataTable
                caption="Líneas de formación"
                rows={rows}
                rowKey={(l) => l.id}
                onRowClick={(l) => { setTouched(false); setDraft(l) }}
                columns={[
                  { header: 'Nombre', cell: (l) => <><p className="font-semibold">{l.name}</p><p className="text-xs text-ink-soft">{l.description}</p></> },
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
              <Button variant={draft.active ? 'dangerSoft' : 'soft'} loading={toggle.isPending} onClick={() => toggle.mutate({ line: draft })}>{draft.active ? 'Desactivar' : 'Activar'}</Button>
            )}
            <Button variant="ghost" onClick={() => setDraft(null)}>Cancelar</Button>
            <Button icon="check" loading={save.isPending} onClick={submit}>Guardar</Button>
          </>
        }
      >
        {draft && (
          <div className="grid gap-4">
            {draft.id && <div><StatusBadge status={draft.active ? 'Activa' : 'Inactiva'} /></div>}
            <FormField label="Nombre" required hint="No puede repetirse (sin importar mayúsculas)." error={touched && draft.name.trim().length < 3 ? 'Escribe un nombre (mínimo 3 caracteres).' : undefined}>{(p) => <Input {...p} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} invalid={p['aria-invalid']} />}</FormField>
            <FormField label="Descripción">{(p) => <Textarea {...p} value={draft.description ?? ''} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />}</FormField>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!inUse}
        title="¿Desactivar de todas formas?"
        message={inUse?.message}
        confirmLabel="Sí, desactivar"
        tone="danger"
        loading={toggle.isPending}
        onCancel={() => setInUse(null)}
        onConfirm={() => inUse && toggle.mutate({ line: inUse.line, confirm: true })}
      />
    </>
  )
}
