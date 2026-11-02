import { useEffect, useMemo, useState } from 'react'
import type { GeneralSettings, MessageKey } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardHeading } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { QueryBoundary } from '@/components/ui/States'
import { FormField, Input, Textarea } from '@/components/ui/FormField'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { fmtShort } from '@/utils/dates'
import { nextId } from '@/utils/misc'

const dayNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const messageLabels: Record<MessageKey, string> = {
  creada: 'Solicitud creada',
  aprobada: 'Solicitud aprobada',
  rechazada: 'Solicitud rechazada',
  cancelada: 'Solicitud cancelada',
  recordatorio: 'Recordatorio previo',
}

function validate(s: GeneralSettings) {
  const errors: string[] = []
  s.periods.forEach((p) => {
    if (!p.name.trim()) errors.push('Todos los periodos académicos necesitan un nombre.')
    if (!p.start || !p.end || p.end < p.start) errors.push(`El periodo “${p.name || 'sin nombre'}” tiene fechas inválidas (el fin debe ser posterior al inicio).`)
  })
  if (s.periods.length && s.periods.filter((p) => p.current).length !== 1) errors.push('Debe haber exactamente un periodo vigente.')
  s.openingHours.forEach((h) => {
    if (!h.closed && h.close <= h.open) errors.push(`${dayNames[h.day]}: la hora de cierre debe ser posterior a la de apertura.`)
  })
  if (s.minHoursToRequest < 0 || s.minHoursToCancel < 0) errors.push('Los tiempos mínimos no pueden ser negativos.')
  ;(Object.keys(s.messages) as MessageKey[]).forEach((k) => {
    if (!s.messages[k].trim()) errors.push(`El texto “${messageLabels[k]}” no puede estar vacío.`)
  })
  return [...new Set(errors)]
}

function Editor({ initial }: { initial: GeneralSettings }) {
  const [draft, setDraft] = useState(initial)
  const [holiday, setHoliday] = useState({ date: '', name: '' })
  useEffect(() => setDraft(initial), [initial])

  const save = useAction((s: GeneralSettings) => services.settings.save(s), { success: 'Parámetros guardados.', invalidate: ['settings'] })
  const errors = useMemo(() => validate(draft), [draft])
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial)
  const set = (patch: Partial<GeneralSettings>) => setDraft((d) => ({ ...d, ...patch }))

  return (
    <div className="space-y-6">
      <Card>
        <CardHeading icon="calendar-days" title="Periodos académicos" subtitle="Define las fechas de cada periodo y cuál está vigente" action={<Button size="sm" variant="soft" icon="plus" onClick={() => set({ periods: [...draft.periods, { id: nextId('p'), name: '', start: '', end: '', current: draft.periods.length === 0 }] })}>Agregar periodo</Button>} />
        <ul className="space-y-3">
          {draft.periods.map((p, i) => (
            <li key={p.id} className="grid items-end gap-3 rounded-xl border border-line/70 p-3 sm:grid-cols-[1.5fr_1fr_1fr_auto_auto]">
              <FormField label="Nombre">{(f) => <Input {...f} value={p.name} onChange={(e) => set({ periods: draft.periods.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} />}</FormField>
              <FormField label="Inicio">{(f) => <Input {...f} type="date" value={p.start} onChange={(e) => set({ periods: draft.periods.map((x, j) => (j === i ? { ...x, start: e.target.value } : x)) })} />}</FormField>
              <FormField label="Fin">{(f) => <Input {...f} type="date" value={p.end} onChange={(e) => set({ periods: draft.periods.map((x, j) => (j === i ? { ...x, end: e.target.value } : x)) })} />}</FormField>
              <label className="flex items-center gap-2 pb-2.5 text-sm font-semibold"><input type="radio" name="current-period" className="accent-brand-700" checked={p.current} onChange={() => set({ periods: draft.periods.map((x, j) => ({ ...x, current: j === i })) })} /> Vigente</label>
              <Button size="sm" variant="dangerSoft" icon="trash" aria-label={`Quitar ${p.name || 'periodo'}`} className="mb-1" onClick={() => set({ periods: draft.periods.filter((_, j) => j !== i) })} />
            </li>
          ))}
          {draft.periods.length === 0 && <li className="text-sm text-ink-soft">No hay periodos configurados.</li>}
        </ul>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeading icon="calendar" title="Días festivos" subtitle="Fechas sin atención" />
          <div className="grid gap-2 sm:grid-cols-[1fr_1.5fr_auto]">
            <Input type="date" aria-label="Fecha del festivo" value={holiday.date} onChange={(e) => setHoliday({ ...holiday, date: e.target.value })} />
            <Input aria-label="Nombre del festivo" placeholder="Nombre" value={holiday.name} onChange={(e) => setHoliday({ ...holiday, name: e.target.value })} />
            <Button variant="soft" icon="plus" disabled={!holiday.date || !holiday.name.trim() || draft.holidays.some((h) => h.date === holiday.date)} onClick={() => { set({ holidays: [...draft.holidays, { id: nextId('h'), ...holiday, name: holiday.name.trim() }].sort((a, b) => a.date.localeCompare(b.date)) }); setHoliday({ date: '', name: '' }) }}>Agregar</Button>
          </div>
          <ul className="mt-4 divide-y divide-line">
            {draft.holidays.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                <span><strong>{fmtShort(h.date)}</strong> · {h.name}</span>
                <button type="button" aria-label={`Quitar ${h.name}`} onClick={() => set({ holidays: draft.holidays.filter((x) => x.id !== h.id) })} className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"><Icon name="trash" size={16} /></button>
              </li>
            ))}
            {draft.holidays.length === 0 && <li className="py-2 text-sm text-ink-soft">Sin festivos configurados.</li>}
          </ul>
        </Card>

        <Card>
          <CardHeading icon="clock" title="Horarios de atención" subtitle="Horario general de la Biblioteca" />
          <ul className="space-y-2">
            {draft.openingHours.map((h, i) => (
              <li key={h.day} className="grid grid-cols-[6.5rem_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 text-sm">
                <div><span className="block font-semibold">{dayNames[h.day]}</span>
                <label className="flex items-center gap-1.5 text-xs text-ink-soft"><input type="checkbox" className="accent-brand-700" checked={h.closed} onChange={(e) => set({ openingHours: draft.openingHours.map((x, j) => (j === i ? { ...x, closed: e.target.checked } : x)) })} /> Cerrado</label></div>
                <Input type="time" aria-label={`${dayNames[h.day]} apertura`} className="min-w-0 px-2" disabled={h.closed} value={h.open} onChange={(e) => set({ openingHours: draft.openingHours.map((x, j) => (j === i ? { ...x, open: e.target.value } : x)) })} />
                <Input type="time" aria-label={`${dayNames[h.day]} cierre`} className="min-w-0 px-2" disabled={h.closed} value={h.close} onChange={(e) => set({ openingHours: draft.openingHours.map((x, j) => (j === i ? { ...x, close: e.target.value } : x)) })} />
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card>
        <CardHeading icon="bell" title="Tiempos mínimos" subtitle="Antelación exigida para solicitar y cancelar" />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Anticipación mínima para solicitar (horas)" hint="Ej.: 24 = no se puede solicitar con menos de un día de antelación.">
            {(f) => <Input {...f} type="number" min={0} value={draft.minHoursToRequest} onChange={(e) => set({ minHoursToRequest: Number(e.target.value) })} />}
          </FormField>
          <FormField label="Anticipación mínima para cancelar (horas)">
            {(f) => <Input {...f} type="number" min={0} value={draft.minHoursToCancel} onChange={(e) => set({ minHoursToCancel: Number(e.target.value) })} />}
          </FormField>
        </div>
      </Card>

      <Card>
        <CardHeading icon="library" title="Repositorio Institucional" subtitle="Enlace de depósito que se muestra en la guía de autoarchivo" />
        <FormField label="URL de depósito" hint="Déjala vacía si aún no está definida: el portal mostrará el repositorio como no disponible.">
          {(f) => <Input {...f} type="url" placeholder="https://repositorio.unicesar.edu.co/…" value={draft.repositoryUrl} onChange={(e) => set({ repositoryUrl: e.target.value })} />}
        </FormField>
      </Card>

      <Card>
        <CardHeading icon="mail" title="Textos de comunicaciones automáticas" subtitle="Correos de notificación y recordatorio. Variables: {{nombre}}, {{servicio}}, {{fecha}}, {{motivo}}" />
        <div className="grid gap-4 lg:grid-cols-2">
          {(Object.keys(messageLabels) as MessageKey[]).map((k) => (
            <FormField key={k} label={messageLabels[k]}>
              {(f) => <Textarea {...f} rows={3} value={draft.messages[k]} onChange={(e) => set({ messages: { ...draft.messages, [k]: e.target.value } })} />}
            </FormField>
          ))}
        </div>
      </Card>

      {errors.length > 0 && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <p className="font-bold">Corrige antes de guardar:</p>
          <ul className="mt-1 list-disc pl-5">{errors.map((e) => <li key={e}>{e}</li>)}</ul>
        </div>
      )}
      <div className="sticky bottom-4 flex flex-wrap justify-end gap-3 rounded-2xl border border-line bg-white/95 p-3 shadow-lg backdrop-blur">
        <Button variant="ghost" disabled={!dirty} onClick={() => setDraft(initial)}>Descartar cambios</Button>
        <Button icon="check" disabled={!dirty || errors.length > 0} loading={save.isPending} onClick={() => save.mutate(draft)}>Guardar parámetros</Button>
      </div>
    </div>
  )
}

/** HU-28 / RF28: parámetros generales de funcionamiento de los servicios. */
export default function SettingsPage() {
  const query = useQuery({ queryKey: qk.settings, queryFn: () => services.settings.get() })
  return (
    <>
      <PageHeader title="Parámetros generales" description="Configura periodos académicos, días festivos, horarios de atención, tiempos mínimos y los textos de las comunicaciones automáticas." />
      <QueryBoundary query={query}>{(s) => <Editor initial={s} />}</QueryBoundary>
    </>
  )
}
