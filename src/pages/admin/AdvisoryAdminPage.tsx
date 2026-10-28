import { useEffect, useMemo, useState } from 'react'
import { useQueries } from '@tanstack/react-query'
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
import { ALL_ADVISORY_TIMES, WEEK_DAYS, advisoryStartTimes } from '@/config/schedule'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { addDaysISO, fmt, fmtShort, fmtTime, mondayOf, today } from '@/utils/dates'
import { cn } from '@/utils/misc'

const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const modalities: Modality[] = ['Presencial', 'Virtual']
type Draft = Partial<AdvisoryTopic> & { name: string }

/** Franjas semanales ("<día>-<hora>") en las que un tema atiende: todo el horario de oficina menos lo bloqueado. */
const offeredOf = (blocked: string[]) =>
  [1, 2, 3, 4, 5, 6].flatMap((d) => advisoryStartTimes(d).map((t) => `${d}-${t}`)).filter((k) => !blocked.includes(k))
const labelOf = (key: string) => {
  const [d, t] = key.split('-')
  return `${dayNames[Number(d)]} ${fmtTime(t)}`
}
const blank: Draft = { name: '', description: '', blockedSlots: [], capacity: 1, modalities: ['Virtual'], validFrom: today(), validTo: addDaysISO(today(), 90), exceptions: [], active: true }

/**
 * RF13: temas de asesoría. Todas las asesorías comparten el horario de oficina;
 * el administrador bloquea las franjas en las que cada tema NO se atiende.
 */
export default function AdvisoryAdminPage() {
  const [draft, setDraft] = useState<Draft | null>(null)
  const [touched, setTouched] = useState(false)
  const [exception, setException] = useState('')
  const [previewId, setPreviewId] = useState<string>()
  const [week, setWeek] = useState(mondayOf(today()))

  const topics = useQuery({ queryKey: qk.topics(false), queryFn: () => services.advisory.listTopics() })
  const users = useQuery({ queryKey: qk.users, queryFn: () => services.users.list() })
  const facilitators = users.data?.filter((u) => u.role === 'facilitador' && u.areas.includes('asesorias')) ?? []
  useEffect(() => { if (!previewId && topics.data?.length) setPreviewId(topics.data[0].id) }, [topics.data, previewId])

  // Calendario combinado: franjas de TODOS los temas activos en la semana mostrada.
  const activeTopics = topics.data?.filter((t) => t.active) ?? []
  const slotQueries = useQueries({
    queries: activeTopics.map((t) => ({ queryKey: qk.slots(t.id, week), queryFn: () => services.advisory.getSlots(t.id, week) })),
  })
  const slotsLoading = slotQueries.some((q) => q.isLoading)
  const selectTopic = (id: string) => {
    setPreviewId(id)
    document.getElementById(`topic-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
  const save = useAction((d: Draft) => services.advisory.saveTopic(d), { success: 'Tema de asesoría guardado.', invalidate: ['topics', 'slots', 'month'], onSuccess: () => setDraft(null) })

  const days = useMemo(() => Array.from({ length: WEEK_DAYS }, (_, i) => addDaysISO(week, i)), [week])

  const open = (d: Draft) => { setTouched(false); setException(''); setDraft(d) }
  const set = (patch: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...patch } : d))
  // HU-13: un facilitador no puede atender dos temas en la misma franja (traslape) dentro del mismo periodo de vigencia.
  const overlap = (() => {
    if (!draft?.facilitatorId || draft.active === false) return undefined
    const mine = offeredOf(draft.blockedSlots ?? [])
    for (const t of topics.data ?? []) {
      if (t.id === draft.id || !t.active || t.facilitatorId !== draft.facilitatorId) continue
      if (t.validTo < (draft.validFrom ?? '') || t.validFrom > (draft.validTo ?? '')) continue
      const shared = offeredOf(t.blockedSlots).filter((k) => mine.includes(k))
      if (shared.length) return `Traslape con «${t.name}»: el mismo facilitador atendería ${shared.length} franja(s) a la vez (por ejemplo ${labelOf(shared[0])}). Bloquea esas franjas en uno de los dos temas.`
    }
    return undefined
  })()
  const weeklySlots = offeredOf(draft?.blockedSlots ?? []).length
  const errs = draft && {
    overlap,
    name: !draft.name.trim() ? 'El tema es obligatorio.' : undefined,
    facilitator: !draft.facilitatorId ? 'Selecciona un facilitador.' : undefined,
    modalities: !draft.modalities?.length ? 'Selecciona al menos una modalidad.' : undefined,
    period: (draft.validTo ?? '') < (draft.validFrom ?? '') ? 'El periodo de vigencia no es válido.' : undefined,
    slots: weeklySlots === 0 && draft.active !== false ? 'El tema no tiene ninguna franja disponible: libera al menos una.' : undefined,
  }
  const hasErrors = !!errs && Object.values(errs).some(Boolean)
  const show = (k: keyof NonNullable<typeof errs>) => (touched ? errs?.[k] : undefined)
  const submit = () => {
    if (!draft) return
    if (hasErrors) return setTouched(true)
    const f = facilitators.find((u) => u.id === draft.facilitatorId)
    save.mutate({ ...draft, facilitatorName: f?.name ?? draft.facilitatorName })
  }
  const toggleSlot = (dow: number, time: string) => {
    const key = `${dow}-${time}`
    const cur = draft?.blockedSlots ?? []
    set({ blockedSlots: cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key] })
  }

  return (
    <>
      <PageHeader title="Asesorías y jornadas" description="Todas las asesorías comparten el horario de oficina (lunes a viernes 8:00–12:00 y 14:00–18:00; sábados 8:00–12:00). Aquí bloqueas las franjas en las que cada tema no se atiende." actions={<Button icon="plus" onClick={() => open(blank)}>Nuevo tema</Button>} />
      <QueryBoundary query={topics}>
        {(list) => (
          <div className="grid gap-6 xl:grid-cols-[1fr_1.1fr]">
            <div className="space-y-3">
              {list.map((t) => (
                <div id={`topic-${t.id}`} key={t.id}>
                <Card className={cn('!p-4 scroll-mt-24', previewId === t.id && 'ring-2 ring-brand-600')}>
                  <div className="flex items-start justify-between gap-2">
                    <div><h2 className="font-bold">{t.name}</h2><p className="text-xs text-ink-soft">Facilitador: {t.facilitatorName}</p></div>
                    <StatusBadge status={t.active ? 'Activa' : 'Inactiva'} />
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-2 text-xs text-ink-soft">
                    <div><dt className="font-bold">Franjas bloqueadas</dt><dd>{t.blockedSlots.length} por semana</dd></div>
                    <div><dt className="font-bold">Cupos / franja</dt><dd>{t.capacity} · {t.modalities.join(', ')}</dd></div>
                    <div><dt className="font-bold">Vigencia</dt><dd>{fmtShort(t.validFrom)} → {fmtShort(t.validTo)}</dd></div>
                    {t.exceptions.length > 0 && <div><dt className="font-bold">Excepciones</dt><dd>{t.exceptions.map(fmtShort).join(', ')}</dd></div>}
                  </dl>
                  <div className="mt-3 flex gap-2">
                    <Button size="sm" variant="soft" icon="pencil" onClick={() => open(t)}>Configurar</Button>
                    <Button size="sm" variant="ghost" icon="calendar-days" onClick={() => setPreviewId(t.id)}>Ver calendario</Button>
                  </div>
                </Card>
                </div>
              ))}
            </div>

            <Card className="h-fit">
              <CardHeading
                icon="calendar-days"
                title="Vista previa del calendario"
                subtitle="Todas las asesorías. Haz clic en un horario para seleccionar su asesoría."
                action={<WeekNav label={`${fmt(week, 'd MMM')} – ${fmt(addDaysISO(week, WEEK_DAYS - 1), 'd MMM')}`} onPrev={() => setWeek(addDaysISO(week, -7))} onNext={() => setWeek(addDaysISO(week, 7))} prevDisabled={week <= mondayOf(today())} />}
              />
              <Legend only={['selected', 'available', 'closed']} labels={{ selected: 'Asesoría seleccionada', available: 'Otra asesoría', closed: 'Sin asesoría' }} />
              <div className="mt-4">
                {slotsLoading ? <LoadingState /> : (
                  <WeekGrid
                    days={days}
                    rows={ALL_ADVISORY_TIMES.map((t) => ({ key: t, label: fmtTime(t) }))}
                    getCell={(d, t) => {
                      // Temas que atienden esa franja (libre u ocupada).
                      const offering = activeTopics.filter((_, i) => slotQueries[i].data?.some((x) => x.date === d && x.time === t && x.state !== 'No disponible'))
                      if (offering.length === 0) return { variant: 'closed', label: '—' }
                      const chosen = offering.find((x) => x.id === previewId)
                      const shown = chosen ?? offering[0]
                      const label = shown.name.split(' ')[0] + (offering.length > 1 && !chosen ? ` +${offering.length - 1}` : '')
                      return { variant: chosen ? 'selected' : 'available', label }
                    }}
                    onSelect={(d, t) => {
                      const offering = activeTopics.filter((_, i) => slotQueries[i].data?.some((x) => x.date === d && x.time === t && x.state !== 'No disponible'))
                      if (offering.length) selectTopic((offering.find((x) => x.id === previewId) ?? offering[0]).id)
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
            <FormField label="Facilitador" required error={show('facilitator')} hint="Solo facilitadores con el área de asesorías.">
              {(p) => (
                <Select {...p} value={draft.facilitatorId ?? ''} onChange={(e) => set({ facilitatorId: e.target.value })} invalid={p['aria-invalid']}>
                  <option value="">Selecciona…</option>
                  {facilitators.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                </Select>
              )}
            </FormField>
            <FormField label="Cupos por franja">{(p) => <Input {...p} type="number" min={1} value={draft.capacity ?? 1} onChange={(e) => set({ capacity: Number(e.target.value) })} />}</FormField>

            <fieldset className="sm:col-span-2">
              <legend className="mb-1 text-sm font-semibold">Franjas en las que este tema se atiende</legend>
              <p className="mb-2 text-xs text-ink-soft">Haz clic en una franja para bloquearla o liberarla (se repite cada semana). Las franjas grises están fuera del horario de oficina.</p>
              <div className="overflow-x-auto">
                <div className="grid min-w-[30rem] gap-1.5" style={{ gridTemplateColumns: '4.5rem repeat(6, minmax(0, 1fr))' }}>
                  <div />
                  {[1, 2, 3, 4, 5, 6].map((d) => <div key={d} className="rounded-lg bg-tint py-1.5 text-center text-xs font-bold text-ink-soft">{dayNames[d]}</div>)}
                  {ALL_ADVISORY_TIMES.map((time) => (
                    <div key={time} className="contents">
                      <div className="flex items-center text-xs font-semibold text-ink-soft">{fmtTime(time)}</div>
                      {[1, 2, 3, 4, 5, 6].map((d) => {
                        const inOffice = advisoryStartTimes(d).includes(time)
                        const blocked = draft.blockedSlots?.includes(`${d}-${time}`)
                        return (
                          <button
                            key={d}
                            type="button"
                            disabled={!inOffice}
                            aria-pressed={!!blocked}
                            aria-label={`${dayNames[d]} ${fmtTime(time)}: ${!inOffice ? 'fuera de horario' : blocked ? 'bloqueada' : 'se atiende'}`}
                            onClick={() => toggleSlot(d, time)}
                            className={cn('h-9 rounded-lg text-xs font-bold transition-colors disabled:cursor-not-allowed', !inOffice ? 'bg-slate-100 text-slate-300' : blocked ? 'bg-amber-100 text-amber-800' : 'bg-emerald-200/80 text-brand-900 hover:bg-emerald-300')}
                          >
                            {!inOffice ? '—' : blocked ? 'Bloqueada' : 'Atiende'}
                          </button>
                        )
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </fieldset>

            <div className="sm:col-span-2 space-y-2">
              <p className="rounded-xl bg-brand-50 p-3 text-sm font-semibold text-brand-800">Franjas que se atienden por semana: {weeklySlots} (cada una de 1 hora, con {draft.capacity ?? 1} cupo(s)).</p>
              {(show('overlap') || show('slots')) && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-800">{show('overlap') ?? show('slots')}</p>}
            </div>
            <fieldset>
              <legend className="mb-1.5 text-sm font-semibold">Modalidad</legend>
              <div className="flex flex-wrap gap-3 pt-1.5">
                {modalities.map((m) => <label key={m} className="flex items-center gap-1.5 text-sm"><input type="checkbox" className="accent-brand-700" checked={draft.modalities?.includes(m)} onChange={(e) => set({ modalities: e.target.checked ? [...(draft.modalities ?? []), m] : (draft.modalities ?? []).filter((x) => x !== m) })} />{m}</label>)}
              </div>
              {show('modalities') && <p role="alert" className="mt-1 text-xs font-medium text-red-600">{show('modalities')}</p>}
            </fieldset>
            <div />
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
