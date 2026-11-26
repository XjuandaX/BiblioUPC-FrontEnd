import { useState } from 'react'
import type { BlockKind, SpaceBlock } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardHeading } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { FormField, Input, Select } from '@/components/ui/FormField'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { daysFromToday, fmtShort, fmtTime } from '@/utils/dates'
import { DAY_BLOCKS, dayBlock, type DayBlockId } from '@/config/schedule'

const kinds: BlockKind[] = ['Evento institucional', 'Mantenimiento', 'Cierre administrativo']

/** RF20: bloqueos institucionales con vista previa de reservas afectadas y confirmación. */
export default function BlocksPage() {
  const [form, setForm] = useState({ spaceId: '', from: daysFromToday(1), to: daysFromToday(1), kind: kinds[0], reason: '', allDay: true, block: 'manana' as DayBlockId })
  const [confirm, setConfirm] = useState(false)
  const [toRemove, setToRemove] = useState<SpaceBlock | null>(null)

  const spaces = useQuery({ queryKey: qk.spaces, queryFn: () => services.spaces.list() })
  const blocks = useQuery({ queryKey: qk.blocks, queryFn: () => services.spaces.listBlocks() })

  // Bloqueo de día completo o solo de un bloque (mañana 8–12 o tarde 2–6) de cada día del rango.
  const block = dayBlock(form.block)
  const payload = { spaceId: form.spaceId, from: form.from, to: form.to, kind: form.kind, reason: form.reason, ...(form.allDay ? {} : { startTime: block.start, endTime: block.end }) }
  const selectableSpaces = spaces.data?.filter((s) => s.status !== 'Inactivo')
  const selectedSpace = selectableSpaces?.find((s) => s.id === form.spaceId)
  const valid = !!selectedSpace && !!form.from && !!form.to && form.to >= form.from && form.reason.trim().length >= 5
  const preview = useQuery({
    queryKey: ['blockPreview', form.spaceId, form.from, form.to, form.allDay, form.block],
    queryFn: () => services.spaces.previewBlock(payload),
    enabled: !!selectedSpace && !!form.from && form.to >= form.from,
  })
  const affected = (selectedSpace && preview.data?.affected) || []

  const create = useAction(() => services.spaces.createBlock(payload, true), {
    success: () => `Bloqueo aplicado. ${affected.length ? `Se cancelaron y notificaron ${affected.length} reserva(s).` : 'No había reservas afectadas.'}`,
    invalidate: ['blocks', 'reservations', 'requests', 'week', 'month', 'blockPreview'],
    onSuccess: () => { setConfirm(false); setForm({ ...form, reason: '' }) },
  })
  const remove = useAction((v: { id: string; reason: string }) => services.spaces.removeBlock(v.id, v.reason), { success: 'Bloqueo quitado. Sus franjas ya se pueden reservar.', invalidate: ['blocks', 'week', 'month', 'blockPreview'], onSuccess: () => setToRemove(null) })

  const spaceName = (id: string) => spaces.data?.find((s) => s.id === id)?.name ?? id

  return (
    <>
      <PageHeader title="Bloqueos institucionales" description="Bloquea espacios por franjas, días o rangos de fechas para actividades prioritarias. Las reservas afectadas se cancelan de forma controlada y trazable." />
      <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <Card>
          <CardHeading icon="ban" title="Nuevo bloqueo" />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Espacio" required className="sm:col-span-2">
              {(p) => <Select {...p} value={selectedSpace?.id ?? ''} onChange={(e) => setForm({ ...form, spaceId: e.target.value })}><option value="">Selecciona…</option>{selectableSpaces?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>}
            </FormField>
            <FormField label="Desde" required>{(p) => <Input {...p} type="date" min={daysFromToday(0)} value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value, to: form.to < e.target.value ? e.target.value : form.to })} />}</FormField>
            <FormField label="Hasta" required error={form.to < form.from ? 'Debe ser igual o posterior a “Desde”.' : undefined}>{(p) => <Input {...p} type="date" min={form.from} value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} invalid={p['aria-invalid']} />}</FormField>
            <fieldset className="sm:col-span-2">
              <legend className="mb-1.5 text-sm font-semibold">¿Qué se bloquea?</legend>
              <div className="flex flex-wrap gap-4 text-sm">
                <label className="flex items-center gap-2"><input type="radio" name="scope" className="accent-brand-700" checked={form.allDay} onChange={() => setForm({ ...form, allDay: true })} /> Días completos</label>
                <label className="flex items-center gap-2"><input type="radio" name="scope" className="accent-brand-700" checked={!form.allDay} onChange={() => setForm({ ...form, allDay: false })} /> Solo la mañana o la tarde</label>
              </div>
            </fieldset>
            {!form.allDay && (
              <>
                <FormField label="Franja horaria" required className="sm:col-span-2" hint="Se bloquea el bloque completo en cada día del rango (los sábados solo hay mañana).">
                  {(p) => <Select {...p} value={form.block} onChange={(e) => setForm({ ...form, block: e.target.value as DayBlockId })}>{DAY_BLOCKS.map((b) => <option key={b.id} value={b.id}>{b.label} ({b.hours})</option>)}</Select>}
                </FormField>
              </>
            )}
            <FormField label="Tipo de bloqueo" className="sm:col-span-2">
              {(p) => <Select {...p} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as BlockKind })}>{kinds.map((k) => <option key={k}>{k}</option>)}</Select>}
            </FormField>
            <FormField label="Motivo" required className="sm:col-span-2">{(p) => <Input {...p} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Ej.: jornada institucional" />}</FormField>
          </div>

          <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
            <p className="font-bold text-amber-900">Reservas afectadas: {affected.length}</p>
            {affected.length > 0 ? (
              <ul className="mt-2 space-y-1 text-amber-900">
                {affected.map((r) => <li key={r.id}>• {r.requesterName} · {fmtShort(r.date)} {fmtTime(r.start)}–{fmtTime(r.end)} <span className="font-mono text-xs">#{r.id}</span></li>)}
              </ul>
            ) : <p className="text-amber-800">{selectedSpace ? 'Ninguna reserva activa en ese rango.' : 'Selecciona un espacio para ver el impacto.'}</p>}
          </div>
          <Button className="mt-5" icon="ban" disabled={!valid} onClick={() => setConfirm(true)}>Aplicar bloqueo</Button>
        </Card>

        <Card>
          <CardHeading title="Bloqueos vigentes" />
          <QueryBoundary query={blocks} isEmpty={(d) => d.length === 0} empty={<EmptyState icon="ban" title="Sin bloqueos" />}>
            {(list) => (
              <ul className="space-y-3">
                {list.map((b) => (
                  <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line/70 p-4">
                    <div>
                      <p className="font-bold">{b.spaceName ?? spaceName(b.spaceId)}</p>
                      <p className="text-sm text-ink-soft">{fmtShort(b.from)} → {fmtShort(b.to)}{b.startTime ? ` · ${DAY_BLOCKS.find((x) => x.start === b.startTime && x.end === b.endTime)?.label ?? `${fmtTime(b.startTime)} – ${fmtTime(b.endTime!)}`}` : ' · todo el día'} · {b.reason}</p>
                      {b.kind && <StatusBadge status={b.kind} tone="amber" className="mt-1" />}
                    </div>
                    <Button size="sm" variant="dangerSoft" icon="trash" onClick={() => setToRemove(b)}>Quitar</Button>
                  </li>
                ))}
              </ul>
            )}
          </QueryBoundary>
        </Card>
      </div>

      <ConfirmDialog open={confirm && valid} title="¿Aplicar el bloqueo?" confirmLabel="Aplicar bloqueo" tone="danger" loading={create.isPending} onCancel={() => setConfirm(false)} onConfirm={() => create.mutate(undefined)}>
        <p className="text-sm text-ink-soft">{spaceName(form.spaceId)} quedará bloqueado del {fmtShort(form.from)} al {fmtShort(form.to)}{form.allDay ? ' (días completos)' : ` en la ${block.label.toLowerCase()} (${block.hours})`}. Motivo: {form.reason}.</p>
        {affected.length > 0 && <p className="mt-2 rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-800">Se cancelarán {affected.length} reserva(s) activas; cada solicitante recibirá una notificación con el motivo.</p>}
      </ConfirmDialog>
      <ConfirmDialog open={!!toRemove} title="Quitar bloqueo" message="El espacio volverá a estar disponible en esas fechas. Las reservas que el bloqueo canceló al crearse no se restauran." reasonLabel="Motivo para quitar el bloqueo" confirmLabel="Quitar bloqueo" tone="danger" loading={remove.isPending} onCancel={() => setToRemove(null)} onConfirm={(reason) => toRemove && remove.mutate({ id: toRemove.id, reason })} />
    </>
  )
}
