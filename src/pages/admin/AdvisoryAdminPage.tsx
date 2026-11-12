import { useEffect, useMemo, useState } from 'react'
import { useQueries } from '@tanstack/react-query'
import type { AdvisoryTopic, Modality } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardHeading } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, LoadingState, QueryBoundary } from '@/components/ui/States'
import { DataTable } from '@/components/ui/DataTable'
import { ListToolbar } from '@/components/ui/ListToolbar'
import { Pagination } from '@/components/ui/Pagination'
import { Modal } from '@/components/ui/Modal'
import { FormField, Input, Select, Textarea } from '@/components/ui/FormField'
import { Legend, WeekGrid, WeekNav } from '@/components/calendar/WeekGrid'
import { ALL_ADVISORY_TIMES, DAY_BLOCKS, WEEK_DAYS, advisoryStartTimes, blockHours, hasBlock, type DayBlock } from '@/config/schedule'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { useServerPage } from '@/hooks/useServerPage'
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
/** Un bloque (mañana o tarde) se atiende si al menos una de sus horas está libre. */
const blockOpen = (blocked: string[], dow: number, b: DayBlock) => blockHours(b).some((t) => !blocked.includes(`${dow}-${t}`))
const blocksPerWeek = (blocked: string[]) => [1, 2, 3, 4, 5, 6].reduce((n, d) => n + DAY_BLOCKS.filter((b) => hasBlock(d, b) && blockOpen(blocked, d, b)).length, 0)
const vigencia = (t: Pick<AdvisoryTopic, 'validFrom' | 'validTo'>) => (t.validFrom && t.validTo ? `${fmtShort(t.validFrom)} → ${fmtShort(t.validTo)}` : 'Sin jornadas configuradas')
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
  // El backend solo acepta como facilitador de una jornada a quien tiene ese rol: el servidor entrega esa lista.
  const users = useQuery({ queryKey: [...qk.users, 'facilitador'], queryFn: () => services.users.list({ role: 'facilitador' }) })
  const facilitators = users.data ?? []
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

  // Un tema sin jornadas en el backend llega sin vigencia: se propone hoy + 90 días para poder guardarlo.
  const open = (d: Draft) => { setTouched(false); setException(''); setDraft({ ...d, validFrom: d.validFrom || today(), validTo: d.validTo || addDaysISO(today(), 90) }) }
  const set = (patch: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...patch } : d))
  // HU-13: un facilitador no puede atender dos temas en la misma franja (traslape) dentro del mismo periodo de vigencia.
  const overlap = (() => {
    if (!draft?.facilitatorId || draft.active === false) return undefined
    const mine = offeredOf(draft.blockedSlots ?? [])
    for (const t of topics.data ?? []) {
      if (t.id === draft.id || !t.active || t.facilitatorId !== draft.facilitatorId) continue
      if (t.validTo < (draft.validFrom ?? '') || t.validFrom > (draft.validTo ?? '')) continue
      const shared = offeredOf(t.blockedSlots).filter((k) => mine.includes(k))
      if (shared.length) return `Traslape con «${t.name}»: el mismo facilitador atendería ${shared.length} franja(s) a la vez (por ejemplo ${labelOf(shared[0])}). Bloquea ese bloque en uno de los dos temas.`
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
    slots: weeklySlots === 0 && draft.active !== false ? 'El tema no tiene ningún bloque disponible: libera al menos uno.' : undefined,
  }
  const hasErrors = !!errs && Object.values(errs).some(Boolean)
  const show = (k: keyof NonNullable<typeof errs>) => (touched ? errs?.[k] : undefined)
  const submit = () => {
    if (!draft) return
    if (hasErrors) return setTouched(true)
    const f = facilitators.find((u) => u.id === draft.facilitatorId)
    save.mutate({ ...draft, facilitatorName: f?.name ?? draft.facilitatorName })
  }
  // HU-13: se bloquea o libera el bloque completo (mañana 8–12 o tarde 2–6), no horas sueltas.
  const toggleBlock = (dow: number, b: DayBlock) => {
    const cur = draft?.blockedSlots ?? []
    const keys = blockHours(b).map((t) => `${dow}-${t}`)
    set({ blockedSlots: blockOpen(cur, dow, b) ? [...new Set([...cur, ...keys])] : cur.filter((k) => !keys.includes(k)) })
  }

  return (
    <>
      <PageHeader title="Asesorías y jornadas" description="Todas las asesorías comparten el horario de oficina (lunes a viernes mañana 8:00–12:00 y tarde 2:00–6:00 p. m.; sábados solo mañana). Aquí eliges en qué bloques se atiende cada tema." />
      <QueryBoundary query={topics}>
        {(list) => (
          <>
          <div className="grid gap-5 xl:grid-cols-[16rem_1fr]">
            {/* Tarjetas compactas: solo lo ligado a fechas y horas. Al elegir una se resalta en el calendario. */}
            <div className="space-y-2 xl:max-h-[34rem] xl:overflow-y-auto xl:pr-1">
              {activeTopics.map((t) => (
                <button
                  id={`topic-${t.id}`}
                  key={t.id}
                  type="button"
                  aria-pressed={previewId === t.id}
                  onClick={() => setPreviewId(t.id)}
                  className={cn('block w-full scroll-mt-24 rounded-xl border bg-white px-3 py-2 text-left transition-shadow hover:shadow-sm', previewId === t.id ? 'border-brand-600 ring-1 ring-brand-600' : 'border-line/70')}
                >
                  <p className="truncate text-sm font-bold">{t.name}</p>
                  <p className="text-[11px] text-ink-soft">{blocksPerWeek(t.blockedSlots)} bloques/semana · {t.capacity} cupo(s)</p>
                  <p className="text-[11px] text-ink-soft">{vigencia(t)}</p>
                </button>
              ))}
              {!activeTopics.length && <p className="rounded-xl bg-tint p-3 text-xs text-ink-soft">No hay temas activos para mostrar en el calendario.</p>}
            </div>

            <Card className="h-fit !p-4">
              <CardHeading
                icon="calendar-days"
                title="Vista previa del calendario"
                subtitle="Todas las asesorías. Haz clic en un horario para seleccionar su asesoría."
                action={<WeekNav label={`${fmt(week, 'd MMM')} – ${fmt(addDaysISO(week, WEEK_DAYS - 1), 'd MMM')}`} onPrev={() => setWeek(addDaysISO(week, -7))} onNext={() => setWeek(addDaysISO(week, 7))} prevDisabled={week <= mondayOf(today())} />}
              />
              <Legend only={['selected', 'available', 'closed']} labels={{ selected: 'Asesoría seleccionada', available: 'Otra asesoría', closed: 'Sin asesoría' }} />
              <div className="mt-3">
                {slotsLoading ? <LoadingState /> : (
                  <WeekGrid
                    compact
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
          <TopicList registered={list.length} onOpen={open} onNew={() => open(blank)} onPreview={(id) => { setPreviewId(id); window.scrollTo({ top: 0, behavior: 'smooth' }) }} />
          </>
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
              <legend className="mb-1 text-sm font-semibold">Bloques en los que este tema se atiende</legend>
              <p className="mb-2 text-xs text-ink-soft">Haz clic en un bloque para bloquearlo o liberarlo (se repite cada semana). Mañana: 8:00 a. m. – 12:00 m. · Tarde: 2:00 – 6:00 p. m. Los sábados solo se atiende en la mañana.</p>
              <div className="overflow-x-auto p-0.5">
                <div className="grid min-w-[30rem] gap-1.5" style={{ gridTemplateColumns: '6.5rem repeat(6, minmax(0, 1fr))' }}>
                  <div />
                  {[1, 2, 3, 4, 5, 6].map((d) => <div key={d} className="rounded-lg bg-tint py-1.5 text-center text-xs font-bold text-ink-soft">{dayNames[d]}</div>)}
                  {DAY_BLOCKS.map((b) => (
                    <div key={b.id} className="contents">
                      <div className="flex flex-col justify-center text-xs font-semibold text-ink-soft"><span className="text-ink">{b.label}</span><span className="text-[10px] font-medium">{b.hours}</span></div>
                      {[1, 2, 3, 4, 5, 6].map((d) => {
                        const inOffice = hasBlock(d, b)
                        const open = inOffice && blockOpen(draft.blockedSlots ?? [], d, b)
                        return (
                          <button
                            key={d}
                            type="button"
                            disabled={!inOffice}
                            aria-pressed={inOffice && !open}
                            aria-label={`${dayNames[d]} ${b.label}: ${!inOffice ? 'fuera de horario' : open ? 'se atiende' : 'bloqueado'}`}
                            onClick={() => toggleBlock(d, b)}
                            className={cn('h-12 rounded-lg text-xs font-bold transition-colors disabled:cursor-not-allowed', !inOffice ? 'bg-slate-100 text-slate-300' : open ? 'bg-emerald-200/80 text-brand-900 hover:bg-emerald-300' : 'bg-amber-100 text-amber-800')}
                          >
                            {!inOffice ? '—' : open ? 'Atiende' : 'Bloqueado'}
                          </button>
                        )
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </fieldset>

            <div className="sm:col-span-2 space-y-2">
              <p className="rounded-xl bg-brand-50 p-3 text-sm font-semibold text-brand-800">Bloques que se atienden por semana: {blocksPerWeek(draft.blockedSlots ?? [])} ({weeklySlots} franjas de 1 hora, con {draft.capacity ?? 1} cupo(s) cada una).</p>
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

/** Todos los temas (activos e inactivos); el servidor pagina de a 10 y busca por nombre. */
function TopicList({ registered, onOpen, onNew, onPreview }: { registered: number; onOpen: (t: AdvisoryTopic) => void; onNew: () => void; onPreview: (id: string) => void }) {
  const [text, setText] = useState('')
  const pg = useServerPage('topics', (q) => services.advisory.listTopicsPage(q), text)

  return (
    <Card padded={false} className="mt-6 p-2 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-3 px-2 pt-2">
        <div>
          <h2 className="text-lg font-bold">Temas de asesoría</h2>
          <p className="text-sm text-ink-soft">{registered} tema(s) registrados</p>
        </div>
        <Button icon="plus" onClick={onNew}>Nuevo tema</Button>
      </div>
      <ListToolbar search={text} onSearch={setText} placeholder="Buscar por nombre del tema…" />
      <QueryBoundary query={pg.query}>{() => !pg.rows.length ? (
        <EmptyState icon="headset" title="Sin temas" description={text.trim() ? 'Ningún tema coincide con la búsqueda.' : 'Crea el primer tema con «Nuevo tema».'} />
      ) : (
        <>
          <DataTable
            caption="Temas de asesoría"
            rows={pg.rows}
            rowKey={(t) => t.id}
            columns={[
              { header: 'Tema', cell: (t) => <><p className="font-semibold">{t.name}</p><p className="text-xs text-ink-soft">Facilitador: {t.facilitatorName || 'Sin asignar'}</p></> },
              { header: 'Atención', cell: (t) => <><p>{blocksPerWeek(t.blockedSlots)} bloques/semana · {t.capacity} cupo(s)</p><p className="text-xs text-ink-soft">{t.modalities.join(', ')}</p></> },
              { header: 'Vigencia', cell: (t) => <><p>{vigencia(t)}</p>{t.exceptions.length > 0 && <p className="text-xs text-ink-soft">{t.exceptions.length} excepción(es)</p>}</> },
              { header: 'Estado', cell: (t) => <StatusBadge status={t.active ? 'Activa' : 'Inactiva'} /> },
              {
                header: 'Acciones',
                hideLabelOnMobile: true,
                cell: (t) => (
                  <div className="flex flex-wrap gap-1.5">
                    <Button size="sm" variant="soft" icon="pencil" onClick={() => onOpen(t)}>Configurar</Button>
                    {t.active && <Button size="sm" variant="ghost" icon="calendar-days" onClick={() => onPreview(t.id)}>Ver calendario</Button>}
                  </div>
                ),
              },
            ]}
          />
          <Pagination page={pg.page} pages={pg.pages} total={pg.total} onChange={pg.setPage} />
        </>
      )}</QueryBoundary>
    </Card>
  )
}
