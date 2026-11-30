import { useRules } from '@/hooks/useRules'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { parseISO } from 'date-fns'
import type { AdvisoryTopic, Appointment, Campus, EducationLevel, Modality } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardHeading } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { Button } from '@/components/ui/Button'
import { FormField, Input, Select, Textarea } from '@/components/ui/FormField'
import { Segmented } from '@/components/ui/Segmented'
import { QueryBoundary } from '@/components/ui/States'
import { LoginRequired } from '@/components/upecito/LoginRequired'
import { useAuth } from '@/context/AuthContext'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { campuses, educationLevels, faculties, facultyNames, facultyOf, semesters } from '@/config/academics'
import { advisoryRequestTimes } from '@/config/schedule'
import { addDaysISO, fmt, fmtTime, today } from '@/utils/dates'
import { cn } from '@/utils/misc'
import { isValidPhone, normalizePhone, PHONE_MESSAGE } from '@/utils/validation'

const MAX_PEOPLE_INPUT = 10

const schema = z
  .object({
    desiredDate: z.string().min(1, 'Elige la fecha que prefieres.'),
    desiredTime: z.string().min(1, 'Elige la hora que prefieres.'),
    need: z.string().trim().min(10, 'Cuéntanos con un poco más de detalle qué necesitas (mínimo 10 caracteres).'),
    educationLevel: z.enum(['UNDERGRADUATE', 'POSTGRADUATE', 'OTHER'], { message: 'Selecciona tu nivel de formación.' }),
    faculty: z.string(),
    program: z.string(),
    semester: z.string(),
    subject: z.string().max(150, 'Máximo 150 caracteres.'),
    groupSize: z.coerce.number<number>({ message: 'Escribe un número.' }).int().min(1, 'Mínimo 1 persona.').max(MAX_PEOPLE_INPUT, `Máximo ${MAX_PEOPLE_INPUT} personas.`),
    members: z.array(z.string()),
    contactPhone: z.string().trim().refine((v) => !v || isValidPhone(v), PHONE_MESSAGE),
    campus: z.string(),
    notes: z.string().max(500, 'Máximo 500 caracteres.'),
    student: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.student && !v.program) ctx.addIssue({ code: 'custom', path: ['program'], message: 'Selecciona tu programa académico.' })
    if (v.student && !v.semester) ctx.addIssue({ code: 'custom', path: ['semester'], message: 'Selecciona tu semestre.' })
    v.members.slice(0, Math.max(0, v.groupSize - 1)).forEach((m, i) => {
      if (m.trim().length < 3) ctx.addIssue({ code: 'custom', path: ['members', i], message: 'Escribe el nombre completo.' })
    })
  })
type FormValues = z.input<typeof schema>
type Parsed = z.output<typeof schema>

/**
 * HU-14: solicitud de asesoría. El usuario elige el tema y propone la fecha y hora que prefiere; la Biblioteca revisa
 * la solicitud y, al aprobarla, asigna la fecha real y quién la atiende. Ya no se escoge una franja libre.
 */
export default function AdvisoryPage() {
  const rules = useRules()

  const { user } = useAuth()
  const navigate = useNavigate()
  const [topicId, setTopicId] = useState<string>()
  const [modality, setModality] = useState<Modality>('Virtual')
  const [accept, setAccept] = useState(false)
  const [acceptError, setAcceptError] = useState(false)
  const [done, setDone] = useState<Appointment | null>(null)

  const topics = useQuery({ queryKey: qk.topics(true), queryFn: () => services.advisory.listTopics(true) })
  const topic = topics.data?.find((t) => t.id === topicId)
  useEffect(() => {
    if (!topicId && topics.data?.length) setTopicId(topics.data[0].id)
  }, [topics.data, topicId])

  const student = user?.userType === 'Estudiante'
  const defaults = (): FormValues => ({
    desiredDate: '',
    desiredTime: '',
    need: '',
    educationLevel: 'UNDERGRADUATE',
    faculty: user?.faculty || facultyOf(user?.program ?? ''),
    program: user?.program ?? '',
    semester: user?.semester ?? '',
    subject: '',
    groupSize: 1,
    members: [],
    contactPhone: user?.phone ?? '',
    campus: user?.campus ?? '',
    notes: '',
    student,
  })
  const form = useForm<FormValues, unknown, Parsed>({ resolver: zodResolver(schema), defaultValues: defaults() })
  // Al iniciar sesión (o cambiar de cuenta) se completan los datos del perfil.
  useEffect(() => form.reset(defaults()), [user?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const { errors } = form.formState
  const faculty = form.watch('faculty')
  const date = form.watch('desiredDate')
  const groupSize = Math.min(MAX_PEOPLE_INPUT, Math.max(1, Number(form.watch('groupSize')) || 1))
  const members = form.watch('members')
  const times = advisoryRequestTimes(date ? parseISO(date).getDay() : undefined)
  const sunday = !!date && parseISO(date).getDay() === 0

  const send = useAction(
    (v: Parsed) =>
      services.advisory.request({
        topicId: topicId!,
        modality,
        need: v.need,
        desiredDate: v.desiredDate,
        desiredTime: v.desiredTime,
        educationLevel: v.educationLevel as EducationLevel,
        faculty: v.faculty,
        program: v.program,
        semester: v.semester,
        subject: v.subject,
        groupSize: v.groupSize,
        members: v.members.slice(0, v.groupSize - 1),
        contactPhone: v.contactPhone ? normalizePhone(v.contactPhone) : '',
        campus: v.campus as Campus | '',
        notes: v.notes,
      }),
    { success: 'Solicitud de asesoría enviada.', invalidate: ['requests', 'appointments', 'advisoryInbox'], onSuccess: setDone },
  )

  const onSubmit = form.handleSubmit(
    (v) => {
      if (!user) return navigate('/login', { state: { from: '/asesorias' } })
      if (!accept) return setAcceptError(true)
      send.mutate(v)
    },
    () => !accept && setAcceptError(true),
  )

  if (done) {
    return (
      <Card className="mx-auto max-w-xl text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-amber-50 text-amber-700"><Icon name="clock" size={30} /></span>
        <h1 className="mt-4 text-2xl font-extrabold">¡Solicitud enviada!</h1>
        <p className="mt-2 text-ink-soft">Radicado <strong className="font-mono">{done.id}</strong> · estado <strong>Pendiente</strong></p>
        <dl className="mx-auto mt-5 max-w-sm space-y-1 rounded-xl bg-tint p-4 text-left text-sm">
          <div className="flex justify-between gap-3"><dt className="text-ink-soft">Tema</dt><dd className="text-right font-semibold">{done.topicName}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-ink-soft">Fecha deseada</dt><dd className="font-semibold first-letter:uppercase">{fmt(done.desiredDate, "EEEE d 'de' MMMM")}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-ink-soft">Hora deseada</dt><dd className="font-semibold">{fmtTime(done.desiredTime)}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-ink-soft">Modalidad</dt><dd className="font-semibold">{done.modality}</dd></div>
        </dl>
        <p className="mt-3 text-sm text-ink-soft">La Biblioteca revisará tu solicitud y te asignará la fecha y hora definitivas. Te avisaremos por correo y lo verás en “Mis solicitudes”.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button to="/mi-espacio/solicitudes">Ir a Mis solicitudes</Button>
          <Button variant="soft" onClick={() => { setDone(null); setAccept(false); form.reset(defaults()) }}>Solicitar otra</Button>
        </div>
      </Card>
    )
  }

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Servicios', to: '/servicios' }, { label: 'Asesorías especializadas' }]}
        title={<>Servicio de Asesorías <span className="text-brand-600">Especializadas</span></>}
        description="Solicita una sesión personalizada con el equipo de la Biblioteca para orientar tus procesos de investigación, búsqueda bibliográfica y normas de citación. Propón la fecha y la hora que prefieres: la Biblioteca confirma la fecha definitiva al aprobar tu solicitud."
      />

      <section aria-labelledby="paso1">
        <p className="text-xs font-bold uppercase tracking-wider text-brand-700">Paso 1 de 2</p>
        <h2 id="paso1" className="mb-3 text-xl font-extrabold">Selecciona la temática de la asesoría</h2>
        <QueryBoundary query={topics} isEmpty={(d) => d.length === 0} empty={<p className="text-ink-soft">No hay asesorías disponibles por ahora.</p>}>
          {(list) => (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {list.map((t: AdvisoryTopic) => (
                <button key={t.id} type="button" onClick={() => setTopicId(t.id)} aria-pressed={topicId === t.id} className={cn('rounded-2xl border-2 bg-white p-4 text-left transition-shadow hover:shadow-md', topicId === t.id ? 'border-asesorias shadow-md' : 'border-line/70')}>
                  <span className="grid size-10 place-items-center rounded-xl bg-asesorias-soft text-asesorias"><Icon name={t.icon} /></span>
                  <h3 className="mt-3 font-bold">{t.name}</h3>
                  <p className="text-xs text-ink-soft">{t.description}</p>
                </button>
              ))}
            </div>
          )}
        </QueryBoundary>
      </section>

      {!user && (
        <section aria-label="Solicitar una asesoría" className="mt-8">
          <LoginRequired action="solicitar una asesoría y recibir la fecha que te asigne la Biblioteca" />
        </section>
      )}

      {user && topic && (
        <form onSubmit={onSubmit} noValidate className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <Card>
            <CardHeading icon="calendar" title="2. Datos de la solicitud" subtitle="Lo que necesitas y cuándo te gustaría la sesión" />
            <div className="mb-4 rounded-xl border-l-4 border-asesorias bg-tint p-3 text-sm">
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">Temática seleccionada</p>
              <p className="font-bold text-asesorias">{topic.name}</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <p className="mb-1.5 text-sm font-semibold">Modalidad</p>
                <Segmented label="Modalidad" value={modality} onChange={setModality} options={[{ value: 'Virtual', label: 'Virtual' }, { value: 'Presencial', label: 'Presencial' }]} />
              </div>
              <FormField label="Fecha deseada" required error={errors.desiredDate?.message ?? (sunday ? 'Los domingos la Biblioteca no atiende.' : undefined)} hint={rules.data ? `Anticipación mínima: ${rules.data.min_notice_days} días hábiles.` : 'Pídela con anticipación y en un día hábil.'}>
                {(p) => <Input {...p} type="date" min={addDaysISO(today(), 1)} {...form.register('desiredDate', { onChange: () => form.setValue('desiredTime', '') })} invalid={p['aria-invalid']} />}
              </FormField>
              <FormField label="Hora deseada" required error={errors.desiredTime?.message} hint="La sesión dura aproximadamente 1 hora.">
                {(p) => (
                  <Select {...p} {...form.register('desiredTime')} disabled={sunday} invalid={p['aria-invalid']}>
                    <option value="">Selecciona…</option>
                    {times.map((t) => <option key={t} value={t}>{fmtTime(t)}</option>)}
                  </Select>
                )}
              </FormField>
              <FormField label="¿Qué necesitas?" required error={errors.need?.message} className="sm:col-span-2">
                {(p) => <Textarea {...p} {...form.register('need')} invalid={p['aria-invalid']} placeholder="Ej.: revisar las normas APA de mi tesis…" />}
              </FormField>
              <FormField label="Asignatura o proyecto" error={errors.subject?.message} className="sm:col-span-2">
                {(p) => <Input {...p} {...form.register('subject')} invalid={p['aria-invalid']} placeholder="Ej.: Trabajo de grado" />}
              </FormField>
              <FormField label="Novedades" hint="Opcional: algo que la Biblioteca deba saber." error={errors.notes?.message} className="sm:col-span-2">
                {(p) => <Textarea {...p} rows={2} maxLength={500} {...form.register('notes')} invalid={p['aria-invalid']} placeholder="Ej.: necesito el enlace con un día de anticipación" />}
              </FormField>
            </div>
          </Card>

          <Card>
            <CardHeading icon="users" title="Tus datos y tu grupo" subtitle="Se toman de tu perfil; puedes ajustarlos" />
            <div className="grid gap-4">
              <FormField label="Sede">
                {(p) => <Select {...p} {...form.register('campus')}><option value="">Selecciona…</option>{campuses.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</Select>}
              </FormField>
              <FormField label="Nivel de formación" required error={errors.educationLevel?.message}>
                {(p) => <Select {...p} {...form.register('educationLevel')} invalid={p['aria-invalid']}>{educationLevels.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}</Select>}
              </FormField>
              <FormField label="Facultad" error={errors.faculty?.message}>
                {(p) => (
                  <Select {...p} {...form.register('faculty', { onChange: () => form.setValue('program', '') })} invalid={p['aria-invalid']}>
                    <option value="">Selecciona tu facultad…</option>
                    {facultyNames.map((f) => <option key={f}>{f}</option>)}
                  </Select>
                )}
              </FormField>
              <FormField label="Programa académico" required={student} error={errors.program?.message}>
                {(p) => (
                  <Select {...p} {...form.register('program')} disabled={!faculty} invalid={p['aria-invalid']}>
                    <option value="">{faculty ? 'Selecciona tu programa…' : 'Primero selecciona una facultad'}</option>
                    {(faculties[faculty] ?? []).map((x) => <option key={x}>{x}</option>)}
                  </Select>
                )}
              </FormField>
              <FormField label="Semestre" required={student} error={errors.semester?.message}>
                {(p) => <Select {...p} {...form.register('semester')} invalid={p['aria-invalid']}><option value="">Selecciona…</option>{semesters.map((s) => <option key={s} value={s}>{s}.º semestre</option>)}</Select>}
              </FormField>
              <FormField label="Número de personas" required error={errors.groupSize?.message} hint="Contándote a ti. Para grupos grandes conviene solicitar una capacitación.">
                {(p) => <Input {...p} type="number" min={1} max={MAX_PEOPLE_INPUT} {...form.register('groupSize')} invalid={p['aria-invalid']} />}
              </FormField>
              {groupSize > 1 && (
                <fieldset className="space-y-2">
                  <legend className="mb-1 text-sm font-semibold">Nombres de los demás integrantes <span className="text-red-600">*</span></legend>
                  {Array.from({ length: groupSize - 1 }, (_, i) => (
                    <div key={i}>
                      <Input aria-label={`Integrante ${i + 2}`} placeholder={`Integrante ${i + 2}: nombre completo`} value={members[i] ?? ''} invalid={!!errors.members?.[i]} onChange={(e) => { const next = [...members]; next[i] = e.target.value; form.setValue('members', next) }} />
                      {errors.members?.[i]?.message && <p role="alert" className="mt-1 text-xs font-medium text-red-600">{errors.members[i]!.message}</p>}
                    </div>
                  ))}
                </fieldset>
              )}
              <FormField label="Celular de contacto" error={errors.contactPhone?.message}>
                {(p) => <Input {...p} type="tel" inputMode="tel" {...form.register('contactPhone')} invalid={p['aria-invalid']} placeholder="300 123 4567" />}
              </FormField>
              <div className={cn('rounded-xl border bg-tint p-3', acceptError && !accept ? 'border-red-300' : 'border-transparent')}>
                <label className="flex gap-3 text-sm">
                  <input type="checkbox" checked={accept} onChange={(e) => { setAccept(e.target.checked); setAcceptError(false) }} className="mt-0.5 size-5 shrink-0 accent-brand-700" />
                  <span>Acepto los términos del servicio y el tratamiento de mis datos personales. <span className="text-red-600">*</span></span>
                </label>
                {acceptError && !accept && <p role="alert" className="mt-2 text-xs font-medium text-red-600">Debes aceptar los términos y el tratamiento de datos.</p>}
              </div>
              <Button type="submit" full icon="send" loading={send.isPending} disabled={!topicId}>Enviar solicitud</Button>
              <p className="text-center text-xs text-ink-soft">Sigue el estado, reprograma o cancela desde <Link to="/mi-espacio/solicitudes" className="font-semibold text-brand-700 underline">Mis solicitudes</Link>.</p>
            </div>
          </Card>
        </form>
      )}
    </>
  )
}
