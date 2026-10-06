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
import { FormField, Input, Textarea } from '@/components/ui/FormField'
import { Segmented } from '@/components/ui/Segmented'
import { LoadingState, QueryBoundary } from '@/components/ui/States'
import { Legend, WeekGrid, WeekNav } from '@/components/calendar/WeekGrid'
import { useAuth } from '@/context/AuthContext'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { WEEK_DAYS } from '@/config/schedule'
import { addDaysISO, fmt, fmtTime, mondayOf, today } from '@/utils/dates'
import { cn } from '@/utils/misc'

const schema = z.object({
  program: z.string().min(3, 'Indica tu facultad o programa académico.'),
  need: z.string().min(10, 'Cuéntanos con un poco más de detalle qué necesitas (mínimo 10 caracteres).'),
})
type FormValues = z.infer<typeof schema>

/** RF14: consulta pública de asesorías y agendamiento en 3 pasos. */
export default function AdvisoryPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [topicId, setTopicId] = useState<string>()
  const [modality, setModality] = useState<Modality>('Virtual')
  const [week, setWeek] = useState(mondayOf(today()))
  const [slot, setSlot] = useState<{ date: string; time: string } | null>(null)
  const [done, setDone] = useState<Appointment | null>(null)

  const topics = useQuery({ queryKey: qk.topics(true), queryFn: () => services.advisory.listTopics(true) })
  const topic = topics.data?.find((t) => t.id === topicId)

  useEffect(() => {
    if (!topicId && topics.data?.length) setTopicId(topics.data[0].id)
  }, [topics.data, topicId])
  useEffect(() => setSlot(null), [topicId, week])
  useEffect(() => {
    if (topic && !topic.modalities.includes(modality)) setModality(topic.modalities[0])
  }, [topic, modality])

  const slots = useQuery({
    queryKey: qk.slots(topicId ?? '', week),
    queryFn: () => services.advisory.getSlots(topicId!, week),
    enabled: !!topicId,
  })

  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { program: user?.program ?? '', need: '' } })
  useEffect(() => { if (user?.program) form.setValue('program', user.program) }, [user, form])

  const book = useAction(
    (v: FormValues) => services.advisory.book(user!.id, { topicId: topicId!, date: slot!.date, time: slot!.time, modality, program: v.program, need: v.need }),
    {
      success: 'Asesoría agendada correctamente.',
      invalidate: ['slots', 'requests', 'appointments'],
      onSuccess: (a) => { setDone(a); qc.invalidateQueries({ queryKey: ['slots'] }) },
    },
  )

  const days = useMemo(() => Array.from({ length: WEEK_DAYS }, (_, i) => addDaysISO(week, i)), [week])
  const times = useMemo(() => [...new Set(slots.data?.map((s) => s.time))].sort(), [slots.data])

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
          <Button variant="soft" onClick={() => { setDone(null); setSlot(null); form.reset({ program: user?.program ?? '', need: '' }) }}>Agendar otra</Button>
        </div>
      </Card>
    )
  }

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Servicios', to: '/servicios' }, { label: 'Asesorías especializadas' }]}
        title={<>Servicio de Asesorías <span className="text-brand-600">Especializadas</span></>}
        description="Agenda una sesión personalizada con el equipo de profesionales del CRAI para orientar tus procesos de investigación, búsqueda bibliográfica y normas de citación."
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
              title="2. Disponibilidad semanal"
              subtitle="Selecciona un bloque disponible para agendar tu asesoría"
              action={<WeekNav label={`Semana del ${fmt(week, 'd')} al ${fmt(addDaysISO(week, WEEK_DAYS - 1), "d 'de' MMM, yyyy")}`} onPrev={() => setWeek(addDaysISO(week, -7))} onNext={() => setWeek(addDaysISO(week, 7))} prevDisabled={week <= mondayOf(today())} />}
            />
            <Legend only={['available', 'occupied', 'closed', 'selected']} />
            <div className="mt-4">
              {slots.isLoading ? <LoadingState label="Consultando franjas…" /> : (
                <WeekGrid
                  days={days}
                  rows={times.map((t) => ({ key: t, label: fmtTime(t) }))}
                  getCell={(d, t) => {
                    const s = slots.data?.find((x) => x.date === d && x.time === t)
                    if (slot?.date === d && slot.time === t) return { variant: 'selected', label: t }
                    if (s?.state === 'Disponible') return { variant: 'available', label: t }
                    if (s?.state === 'Ocupado') return { variant: 'occupied', label: 'Ocupado' }
                    return { variant: 'closed', label: '—' }
                  }}
                  onSelect={(d, t) => setSlot({ date: d, time: t })}
                />
              )}
            </div>
            <p className="mt-4 flex items-center gap-2 text-xs text-ink-soft"><Icon name="info" size={14} /> Cada sesión dura aproximadamente {topic.slotMinutes} minutos.</p>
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
              <FormField label="Facultad o programa académico" required error={form.formState.errors.program?.message}>
                {(p) => <Input {...p} {...form.register('program')} invalid={p['aria-invalid']} placeholder="Selecciona o escribe tu programa…" />}
              </FormField>
              <FormField label="Tema específico o motivo de la consulta" required error={form.formState.errors.need?.message}>
                {(p) => <Textarea {...p} {...form.register('need')} invalid={p['aria-invalid']} placeholder="Ej.: búsqueda de literatura para proyecto de grado…" />}
              </FormField>
              {!user && <p className="rounded-xl bg-tint p-3 text-xs text-ink-soft">Para confirmar necesitas iniciar sesión con tu correo institucional.</p>}
              <Button type="submit" full icon="calendar" loading={book.isPending} disabled={!slot}>{user ? 'Agendar asesoría' : 'Iniciar sesión para agendar'}</Button>
              <p className="text-center text-xs text-ink-soft">Podrás reprogramar o cancelar desde <Link to="/mi-espacio/solicitudes" className="font-semibold text-brand-700 underline">Mis solicitudes</Link>.</p>
            </form>
          </Card>
        </div>
      )}

      <section className="mt-10 grid items-center gap-6 rounded-2xl border border-line/70 bg-white p-6 md:grid-cols-[1.2fr_1fr]">
        <div>
          <span className="rounded-full bg-tint px-3 py-1 text-xs font-bold uppercase text-ink-soft">Servicio para unidades académicas</span>
          <h2 className="mt-3 text-2xl font-extrabold">Líneas de capacitación grupal para docentes y cursos</h2>
          <p className="mt-2 text-sm text-ink-soft">Si eres docente o líder de semillero, puedes coordinar talleres colectivos de alfabetización informacional en tu aula o en las salas del CRAI.</p>
          <Button to="/mi-espacio/capacitacion/nueva" className="mt-5" icon="send">Solicitar capacitación grupal</Button>
        </div>
        <div className="hidden aspect-video place-items-center rounded-xl bg-gradient-to-br from-brand-100 to-lime-soft text-brand-700 md:grid"><Icon name="graduation-cap" size={48} /></div>
      </section>
    </>
  )
}
