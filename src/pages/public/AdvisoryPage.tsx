import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import type { AdvisoryTopic, Appointment, Modality } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardHeading } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { Button } from '@/components/ui/Button'
import { FormField, Select, Textarea } from '@/components/ui/FormField'
import { Segmented } from '@/components/ui/Segmented'
import { LoadingState, QueryBoundary } from '@/components/ui/States'
import { Legend, WeekGrid, WeekNav } from '@/components/calendar/WeekGrid'
import { MonthGrid } from '@/components/calendar/MonthGrid'
import { useAuth } from '@/context/AuthContext'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { faculties, facultyNames } from '@/config/academics'
import { ALL_ADVISORY_TIMES, WEEK_DAYS } from '@/config/schedule'
import { addDaysISO, fmt, fmtTime, mondayOf, today } from '@/utils/dates'
import { cn } from '@/utils/misc'

const schema = z.object({
  faculty: z.string().min(1, 'Selecciona tu facultad.'),
  program: z.string().min(1, 'Selecciona tu programa académico.'),
  need: z.string().min(10, 'Cuéntanos con un poco más de detalle qué necesitas (mínimo 10 caracteres).'),
})
type FormValues = z.infer<typeof schema>

/** RF14: consulta pública de asesorías y agendamiento en 3 pasos, con vista semanal y mensual. */
export default function AdvisoryPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [topicId, setTopicId] = useState<string>()
  const [modality, setModality] = useState<Modality>('Virtual')
  const [view, setView] = useState<'semana' | 'mes'>('semana')
  const [week, setWeek] = useState(mondayOf(today()))
  const [month, setMonth] = useState(today().slice(0, 7))
  const [slot, setSlot] = useState<{ date: string; time: string } | null>(null)
  const [done, setDone] = useState<Appointment | null>(null)

  const topics = useQuery({ queryKey: qk.topics(true), queryFn: () => services.advisory.listTopics(true) })
  const topic = topics.data?.find((t) => t.id === topicId)

  useEffect(() => {
    if (!topicId && topics.data?.length) setTopicId(topics.data[0].id)
  }, [topics.data, topicId])
  useEffect(() => setSlot(null), [topicId, week, month, view])
  useEffect(() => {
    if (topic && !topic.modalities.includes(modality)) setModality(topic.modalities[0])
  }, [topic, modality])

  // En vista mensual, al elegir un día se consultan las franjas de esa semana.
  const [pickedDay, setPickedDay] = useState<string>()
  useEffect(() => setPickedDay(undefined), [topicId, month, view])
  const slotsWeek = view === 'mes' && pickedDay ? mondayOf(pickedDay) : week

  const slots = useQuery({
    queryKey: qk.slots(topicId ?? '', slotsWeek),
    queryFn: () => services.advisory.getSlots(topicId!, slotsWeek),
    enabled: !!topicId && (view === 'semana' || !!pickedDay),
  })
  const monthQ = useQuery({
    queryKey: qk.month(topicId ?? '', month),
    queryFn: () => services.advisory.getMonth(topicId!, month),
    enabled: !!topicId && view === 'mes',
  })

  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { faculty: '', program: '', need: '' } })
  const faculty = form.watch('faculty')
  const programs = faculty ? faculties[faculty] ?? [] : []
  const { errors } = form.formState

  const book = useAction(
    (v: FormValues) => services.advisory.book(user!.id, { topicId: topicId!, date: slot!.date, time: slot!.time, modality, faculty: v.faculty, program: v.program, need: v.need }),
    {
      success: 'Asesoría agendada correctamente.',
      invalidate: ['slots', 'month', 'requests', 'appointments'],
      onSuccess: (a) => { setDone(a); qc.invalidateQueries({ queryKey: ['slots'] }) },
    },
  )

  const days = useMemo(() => Array.from({ length: WEEK_DAYS }, (_, i) => addDaysISO(week, i)), [week])
  const dayFree = (date: string) => slots.data?.filter((s) => s.date === date && s.state === 'Disponible') ?? []

  const onSubmit = form.handleSubmit((v) => {
    if (!user) return navigate('/login', { state: { from: '/asesorias' } })
    book.mutate(v)
  })

  if (done) {
    return (
      <Card className="mx-auto max-w-xl text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-brand-100 text-brand-700"><Icon name="check-circle" size={30} /></span>
        <h1 className="mt-4 text-2xl font-extrabold">¡Asesoría agendada!</h1>
        <p className="mt-2 text-ink-soft">Radicado <strong className="font-mono">{done.id}</strong></p>
        <dl className="mx-auto mt-5 max-w-sm space-y-1 rounded-xl bg-tint p-4 text-left text-sm">
          <div className="flex justify-between"><dt className="text-ink-soft">Tema</dt><dd className="font-semibold">{done.topicName}</dd></div>
          <div className="flex justify-between"><dt className="text-ink-soft">Fecha</dt><dd className="font-semibold">{fmt(done.date, "EEEE d 'de' MMMM")}</dd></div>
          <div className="flex justify-between"><dt className="text-ink-soft">Hora</dt><dd className="font-semibold">{fmtTime(done.time)}</dd></div>
          <div className="flex justify-between"><dt className="text-ink-soft">Modalidad</dt><dd className="font-semibold">{done.modality}</dd></div>
        </dl>
        <p className="mt-3 text-xs text-ink-soft">Podrás reprogramar o cancelar desde “Mis solicitudes”.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button to="/mi-espacio/solicitudes">Ir a Mis solicitudes</Button>
          <Button variant="soft" onClick={() => { setDone(null); setSlot(null); form.reset() }}>Agendar otra</Button>
        </div>
      </Card>
    )
  }

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Servicios', to: '/servicios' }, { label: 'Asesorías especializadas' }]}
        title={<>Servicio de Asesorías <span className="text-brand-600">Especializadas</span></>}
        description="Agenda una sesión personalizada con el equipo de profesionales de la Biblioteca para orientar tus procesos de investigación, búsqueda bibliográfica y normas de citación."
      />

      <section aria-labelledby="paso1">
        <p className="text-xs font-bold uppercase tracking-wider text-brand-700">Paso 1 de 3</p>
        <h2 id="paso1" className="mb-3 text-xl font-extrabold">Selecciona la temática de la asesoría</h2>
        <QueryBoundary query={topics} isEmpty={(d) => d.length === 0} empty={<p className="text-ink-soft">No hay asesorías disponibles por ahora.</p>}>
          {(list) => (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {list.map((t: AdvisoryTopic) => (
                <button key={t.id} type="button" onClick={() => setTopicId(t.id)} aria-pressed={topicId === t.id} className={cn('rounded-2xl border-2 bg-white p-4 text-left transition-shadow hover:shadow-md', topicId === t.id ? 'border-cyan shadow-md' : 'border-line/70')}>
                  <span className="grid size-10 place-items-center rounded-xl bg-cyan-soft text-cyan"><Icon name={t.icon} /></span>
                  <h3 className="mt-3 font-bold">{t.name}</h3>
                  <p className="text-xs text-ink-soft">{t.description}</p>
                </button>
              ))}
            </div>
          )}
        </QueryBoundary>
      </section>

      {topic && (
        <div className="mt-8 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <Card>
            <CardHeading
              icon="calendar-days"
              title="2. Disponibilidad"
              subtitle="Selecciona un bloque disponible para agendar tu asesoría"
              action={
                <div className="flex flex-wrap items-center gap-2">
                  <Segmented label="Tipo de vista" value={view} onChange={setView} options={[{ value: 'semana', label: 'Semanal' }, { value: 'mes', label: 'Mensual' }]} />
                  {view === 'semana' && (
                    <WeekNav label={`${fmt(week, 'd')} al ${fmt(addDaysISO(week, WEEK_DAYS - 1), "d 'de' MMM, yyyy")}`} onPrev={() => setWeek(addDaysISO(week, -7))} onNext={() => setWeek(addDaysISO(week, 7))} prevDisabled={week <= mondayOf(today())} />
                  )}
                </div>
              }
            />
            <Legend only={view === 'semana' ? ['available', 'occupied', 'closed', 'selected'] : ['available', 'occupied', 'closed']} labels={{ occupied: view === 'mes' ? 'Sin cupos' : 'Ocupado' }} />
            <div className="mt-4">
              {view === 'semana' ? (
                slots.isLoading ? <LoadingState label="Consultando franjas…" /> : (
                  <WeekGrid
                    days={days}
                    rows={ALL_ADVISORY_TIMES.map((t) => ({ key: t, label: fmtTime(t) }))}
                    getCell={(d, t) => {
                      const s = slots.data?.find((x) => x.date === d && x.time === t)
                      if (slot?.date === d && slot.time === t) return { variant: 'selected', label: t }
                      if (s?.state === 'Disponible') return { variant: 'available', label: t }
                      if (s?.state === 'Ocupado') return { variant: 'occupied', label: 'Ocupado' }
                      return { variant: 'closed', label: '—' }
                    }}
                    onSelect={(d, t) => setSlot({ date: d, time: t })}
                  />
                )
              ) : monthQ.isLoading ? <LoadingState label="Consultando disponibilidad…" /> : (
                <>
                  <MonthGrid month={month} onMonthChange={setMonth} states={monthQ.data ?? {}} selectedDay={pickedDay ?? slot?.date} onSelectDay={(d) => { setPickedDay(d); setSlot(null) }} />
                  {pickedDay && (
                    <div className="mt-5 border-t border-line pt-4">
                      <p className="mb-2 text-sm font-bold first-letter:uppercase">{fmt(pickedDay, "EEEE d 'de' MMMM")} — horarios disponibles</p>
                      {slots.isLoading ? <LoadingState /> : dayFree(pickedDay).length === 0 ? (
                        <p className="text-sm text-ink-soft">No quedan franjas libres este día.</p>
                      ) : (
                        <ul className="flex flex-wrap gap-2">
                          {dayFree(pickedDay).map((s) => (
                            <li key={s.time}>
                              <button type="button" aria-pressed={slot?.date === s.date && slot.time === s.time} onClick={() => setSlot({ date: s.date, time: s.time })} className={cn('rounded-lg px-4 py-2 text-sm font-bold', slot?.time === s.time && slot.date === s.date ? 'bg-lime ring-2 ring-brand-700' : 'bg-emerald-200/80 text-brand-900 hover:bg-emerald-300')}>{fmtTime(s.time)}</button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
            <p className="mt-4 flex items-center gap-2 text-xs text-ink-soft"><Icon name="info" size={14} /> Cada sesión dura aproximadamente 1 hora. Horario: lunes a viernes 8:00–12:00 y 14:00–18:00; sábados 8:00–12:00.</p>
          </Card>

          <Card>
            <CardHeading icon="calendar" title="3. Agendar asesoría" subtitle="Completa los detalles de tu cita" />
            <div className="mb-4 rounded-xl border-l-4 border-cyan bg-tint p-3 text-sm">
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">Temática seleccionada</p>
              <p className="font-bold text-cyan">{topic.name}</p>
              <p className="text-xs text-ink-soft">Facilitador: {topic.facilitatorName}</p>
            </div>

            <p className="mb-1.5 text-sm font-semibold">Modalidad de atención</p>
            <Segmented label="Modalidad" value={modality} onChange={setModality} options={topic.modalities.map((m) => ({ value: m, label: m }))} />

            <form onSubmit={onSubmit} className="mt-4 space-y-4" noValidate>
              <div>
                <p className="mb-1.5 text-sm font-semibold">Horario reservado</p>
                <p className={cn('rounded-xl bg-tint px-3.5 py-2.5 text-sm', !slot && 'text-ink-soft')}>
                  {slot ? `${fmt(slot.date, "EEEE d 'de' MMMM")}, ${fmtTime(slot.time)}` : 'Elige una franja en el calendario'}
                </p>
              </div>
              <FormField label="Facultad" required error={errors.faculty?.message}>
                {(p) => (
                  <Select {...p} {...form.register('faculty', { onChange: () => form.setValue('program', '') })} invalid={p['aria-invalid']}>
                    <option value="">Selecciona tu facultad…</option>
                    {facultyNames.map((f) => <option key={f}>{f}</option>)}
                  </Select>
                )}
              </FormField>
              <FormField label="Programa académico" required error={errors.program?.message}>
                {(p) => (
                  <Select {...p} {...form.register('program')} disabled={!faculty} invalid={p['aria-invalid']}>
                    <option value="">{faculty ? 'Selecciona tu programa…' : 'Primero selecciona una facultad'}</option>
                    {programs.map((x) => <option key={x}>{x}</option>)}
                  </Select>
                )}
              </FormField>
              <FormField label="Tema específico o motivo de la consulta" required error={errors.need?.message}>
                {(p) => <Textarea {...p} {...form.register('need')} invalid={p['aria-invalid']} placeholder="Ej.: búsqueda de literatura para proyecto de grado…" />}
              </FormField>
              {!user && <p className="rounded-xl bg-tint p-3 text-xs text-ink-soft">Para confirmar necesitas iniciar sesión con tu correo institucional.</p>}
              <Button type="submit" full icon="calendar" loading={book.isPending} disabled={!slot}>{user ? 'Agendar asesoría' : 'Iniciar sesión para agendar'}</Button>
              <p className="text-center text-xs text-ink-soft">Podrás reprogramar o cancelar desde <Link to="/mi-espacio/solicitudes" className="font-semibold text-brand-700 underline">Mis solicitudes</Link>.</p>
            </form>
          </Card>
        </div>
      )}
    </>
  )
}
