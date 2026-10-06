import { useEffect, useMemo, useState } from 'react'
import type { AdvisoryTopic, Modality } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardHeading } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { LoadingState, QueryBoundary } from '@/components/ui/States'
import { Modal } from '@/components/ui/Modal'
import { FormField, Input, Select, Textarea } from '@/components/ui/FormField'
import { Legend, WeekGrid, WeekNav } from '@/components/calendar/WeekGrid'
import { WEEK_DAYS } from '@/config/schedule'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { addDaysISO, fmt, fmtShort, fmtTime, mondayOf, today } from '@/utils/dates'
import { cn } from '@/utils/misc'

const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const modalities: Modality[] = ['Presencial', 'Virtual', 'Híbrida']
type Draft = Partial<AdvisoryTopic> & { name: string }
const blank: Draft = { name: '', description: '', days: [1, 2, 3, 4, 5], startTime: '08:00', endTime: '12:00', slotMinutes: 60, capacity: 1, modalities: ['Virtual'], validFrom: today(), validTo: addDaysISO(today(), 90), exceptions: [], active: true }

/** RF13: temas de asesoría y jornadas recurrentes, con vista previa en calendario. */
export default function AdvisoryAdminPage() {
  const [draft, setDraft] = useState<Draft | null>(null)
  const [touched, setTouched] = useState(false)
  const [exception, setException] = useState('')
  const [previewId, setPreviewId] = useState<string>()
  const [week, setWeek] = useState(mondayOf(today()))

  const topics = useQuery({ queryKey: qk.topics(false), queryFn: () => services.advisory.listTopics() })
  const users = useQuery({ queryKey: qk.users, queryFn: () => services.users.list() })
  const facilitators = users.data?.filter((u) => u.role === 'facilitador') ?? []
  useEffect(() => { if (!previewId && topics.data?.length) setPreviewId(topics.data[0].id) }, [topics.data, previewId])

  const slots = useQuery({ queryKey: qk.slots(previewId ?? '', week), queryFn: () => services.advisory.getSlots(previewId!, week), enabled: !!previewId })
  const save = useAction((d: Draft) => services.advisory.saveTopic(d), { success: 'Tema de asesoría guardado.', invalidate: ['topics', 'slots'], onSuccess: () => setDraft(null) })

  const days = useMemo(() => Array.from({ length: WEEK_DAYS }, (_, i) => addDaysISO(week, i)), [week])
  const times = useMemo(() => [...new Set(slots.data?.map((s) => s.time))].sort(), [slots.data])

  const open = (d: Draft) => { setTouched(false); setException(''); setDraft(d) }
  const set = (patch: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...patch } : d))
  const errs = draft && {
    name: !draft.name.trim() ? 'El tema es obligatorio.' : undefined,
    days: !draft.days?.length ? 'Selecciona al menos un día.' : undefined,
    time: (draft.endTime ?? '') <= (draft.startTime ?? '') ? 'La hora final debe ser posterior a la inicial.' : undefined,
    period: (draft.validTo ?? '') < (draft.validFrom ?? '') ? 'El periodo de vigencia no es válido.' : undefined,
  }
  const hasErrors = !!errs && Object.values(errs).some(Boolean)
  const submit = () => {
    if (!draft) return
    if (hasErrors) return setTouched(true)
    const f = facilitators.find((u) => u.id === draft.facilitatorId)
    save.mutate({ ...draft, facilitatorName: f?.name ?? draft.facilitatorName })
  }
  const show = (k: keyof NonNullable<typeof errs>) => (touched ? errs?.[k] : undefined)

  return (
    <>
      <PageHeader title="Asesorías y jornadas" description="Configura los temas de asesoría y sus jornadas recurrentes: facilitador, días, horario, franjas, cupos, vigencia y excepciones." actions={<Button icon="plus" onClick={() => open(blank)}>Nuevo tema</Button>} />
      <QueryBoundary query={topics}>
        {(list) => (
          <div className="grid gap-6 xl:grid-cols-[1fr_1.1fr]">
            <div className="space-y-3">
              {list.map((t) => (
                <Card key={t.id} className={cn('!p-4', previewId === t.id && 'ring-2 ring-brand-600')}>
                  <div className="flex items-start justify-between gap-2">
                    <div><h2 className="font-bold">{t.name}</h2><p className="text-xs text-ink-soft">Facilitador: {t.facilitatorName}</p></div>
                    <StatusBadge status={t.active ? 'Activa' : 'Inactiva'} />
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-2 text-xs text-ink-soft">
                    <div><dt className="font-bold">Días</dt><dd>{t.days.map((d) => dayNames[d]).join(', ')}</dd></div>
                    <div><dt className="font-bold">Horario</dt><dd>{fmtTime(t.startTime)} – {fmtTime(t.endTime)} · {t.slotMinutes} min</dd></div>
                    <div><dt className="font-bold">Cupos / franja</dt><dd>{t.capacity} · {t.modalities.join(', ')}</dd></div>
                    <div><dt className="font-bold">Vigencia</dt><dd>{fmtShort(t.validFrom)} → {fmtShort(t.validTo)}</dd></div>
                    {t.exceptions.length > 0 && <div className="col-span-2"><dt className="font-bold">Excepciones</dt><dd>{t.exceptions.map(fmtShort).join(', ')}</dd></div>}
                  </dl>
                  <div className="mt-3 flex gap-2">
                    <Button size="sm" variant="soft" icon="pencil" onClick={() => open(t)}>Configurar</Button>
                    <Button size="sm" variant="ghost" icon="calendar-days" onClick={() => setPreviewId(t.id)}>Ver calendario</Button>
                  </div>
                </Card>
              ))}
            </div>

            <Card className="h-fit">
              <CardHeading
                icon="calendar-days"
                title="Vista previa del calendario"
                subtitle={list.find((t) => t.id === previewId)?.name}
                action={<WeekNav label={`${fmt(week, 'd MMM')} – ${fmt(addDaysISO(week, WEEK_DAYS - 1), 'd MMM')}`} onPrev={() => setWeek(addDaysISO(week, -7))} onNext={() => setWeek(addDaysISO(week, 7))} prevDisabled={week <= mondayOf(today())} />}
              />
              <Legend only={['available', 'occupied', 'closed']} />
              <div className="mt-4">
                {slots.isLoading ? <LoadingState /> : (
                  <WeekGrid
                    days={days}
                    rows={times.map((t) => ({ key: t, label: fmtTime(t) }))}
                    getCell={(d, t) => {
                      const s = slots.data?.find((x) => x.date === d && x.time === t)
                      return s?.state === 'Disponible' ? { variant: 'available', label: t } : s?.state === 'Ocupado' ? { variant: 'occupied' } : { variant: 'closed', label: '—' }
                    }}
                  />
                )}
              </div>
            </Card>
          </div>
        )}
      </QueryBoundary>

      <Modal open={!!draft} size="lg" title={draft?.id ? 'Configurar tema de asesoría' : 'Nuevo tema de asesoría'} onClose={() => setDraft(null)} footer={<><Button variant="ghost" onClick={() => setDraft(null)}>Cancelar</Button><Button icon="check" loading={save.isPending} onClick={submit}>Guardar</Button></>}>
        {draft && (
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Tema" required error={show('name')} className="sm:col-span-2">{(p) => <Input {...p} value={draft.name} onChange={(e) => set({ name: e.target.value })} invalid={p['aria-invalid']} />}</FormField>
            <FormField label="Descripción" className="sm:col-span-2">{(p) => <Textarea {...p} rows={2} value={draft.description ?? ''} onChange={(e) => set({ description: e.target.value })} />}</FormField>
            <FormField label="Facilitador">
              {(p) => (
                <Select {...p} value={draft.facilitatorId ?? ''} onChange={(e) => set({ facilitatorId: e.target.value })}>
                  <option value="">Selecciona…</option>
                  {facilitators.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                </Select>
              )}
            </FormField>
            <FormField label="Cupos por franja">{(p) => <Input {...p} type="number" min={1} value={draft.capacity ?? 1} onChange={(e) => set({ capacity: Number(e.target.value) })} />}</FormField>
            <fieldset className="sm:col-span-2">
              <legend className="mb-1.5 text-sm font-semibold">Días de atención</legend>
              <div className="flex flex-wrap gap-2">
                {dayNames.map((n, i) => {
                  const on = draft.days?.includes(i)
                  return <button key={n} type="button" aria-pressed={on} onClick={() => set({ days: on ? draft.days!.filter((d) => d !== i) : [...(draft.days ?? []), i] })} className={cn('rounded-full px-3 py-1 text-sm font-semibold', on ? 'bg-brand-700 text-white' : 'bg-tint text-ink-soft')}>{n}</button>
                })}
              </div>
              {show('days') && <p role="alert" className="mt-1 text-xs font-medium text-red-600">{show('days')}</p>}
            </fieldset>
            <FormField label="Hora de inicio">{(p) => <Input {...p} type="time" value={draft.startTime} onChange={(e) => set({ startTime: e.target.value })} />}</FormField>
            <FormField label="Hora de fin" error={show('time')}>{(p) => <Input {...p} type="time" value={draft.endTime} onChange={(e) => set({ endTime: e.target.value })} invalid={p['aria-invalid']} />}</FormField>
            <FormField label="Duración de cada franja (min)">{(p) => <Select {...p} value={draft.slotMinutes} onChange={(e) => set({ slotMinutes: Number(e.target.value) })}>{[30, 45, 60, 90, 120].map((m) => <option key={m} value={m}>{m} minutos</option>)}</Select>}</FormField>
            <fieldset>
              <legend className="mb-1.5 text-sm font-semibold">Modalidad</legend>
              <div className="flex flex-wrap gap-3 pt-1.5">
                {modalities.map((m) => <label key={m} className="flex items-center gap-1.5 text-sm"><input type="checkbox" className="accent-brand-700" checked={draft.modalities?.includes(m)} onChange={(e) => set({ modalities: e.target.checked ? [...(draft.modalities ?? []), m] : (draft.modalities ?? []).filter((x) => x !== m) })} />{m}</label>)}
              </div>
            </fieldset>
            <FormField label="Vigente desde">{(p) => <Input {...p} type="date" value={draft.validFrom} onChange={(e) => set({ validFrom: e.target.value })} />}</FormField>
            <FormField label="Vigente hasta" error={show('period')}>{(p) => <Input {...p} type="date" value={draft.validTo} onChange={(e) => set({ validTo: e.target.value })} invalid={p['aria-invalid']} />}</FormField>
            <div className="sm:col-span-2">
              <p className="mb-1.5 text-sm font-semibold">Excepciones (fechas sin atención)</p>
              <div className="flex gap-2">
                <Input type="date" aria-label="Fecha de excepción" value={exception} onChange={(e) => setException(e.target.value)} />
                <Button variant="soft" icon="plus" disabled={!exception || draft.exceptions?.includes(exception)} onClick={() => { set({ exceptions: [...(draft.exceptions ?? []), exception] }); setException('') }}>Agregar</Button>
              </div>
              <ul className="mt-2 flex flex-wrap gap-2">
                {draft.exceptions?.map((d) => (
                  <li key={d} className="flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">{fmtShort(d)}<button type="button" aria-label={`Quitar ${d}`} onClick={() => set({ exceptions: draft.exceptions!.filter((x) => x !== d) })}><Icon name="x" size={12} /></button></li>
                ))}
              </ul>
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2"><input type="checkbox" className="size-4 accent-brand-700" checked={draft.active} onChange={(e) => set({ active: e.target.checked })} /> Tema activo (visible para agendar)</label>
          </div>
        )}
      </Modal>
    </>
  )
}
