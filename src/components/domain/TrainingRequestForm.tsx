import { useRules } from '@/hooks/useRules'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import type { Modality, TrainingRequest, TrainingRequestPayload } from '@/types'
import { Upecito } from '@/components/upecito/Upecito'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { FormField, Input, Select, Textarea } from '@/components/ui/FormField'
import { QueryBoundary } from '@/components/ui/States'
import { useAuth } from '@/context/AuthContext'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { daysFromToday, fmt, fmtTime } from '@/utils/dates'
import { isAdministrative } from '@/utils/validation'
import { RequesterDataFields, TermsCheck, useRequesterData } from './RequesterDataFields'

/** Participantes por solicitud (parámetro `training-max-participants` del backend, 25). */
const MAX_PARTICIPANTS = 25

const modalities: Modality[] = ['Presencial', 'Virtual']

const schema = z.object({
  modality: z.enum(['Presencial', 'Virtual'], { message: 'Selecciona la modalidad.' }),
  lineId: z.string().min(1, 'Selecciona una línea de formación.'),
  date: z.string().min(1, 'Selecciona la fecha deseada.').refine((d) => d >= daysFromToday(1), 'La fecha debe ser posterior a hoy.'),
  time: z.string().min(1, 'Indica la hora deseada.'),
  objective: z.string().min(10, 'Describe el objetivo o motivo (mínimo 10 caracteres).').max(500, 'Máximo 500 caracteres.'),
  group: z.string().min(2, 'Indica el grupo, la asignatura o la dependencia.'),
  participants: z.coerce.number<number>({ message: 'Escribe un número.' }).int('Debe ser un número entero.').min(1, 'Mínimo 1 participante.').max(MAX_PARTICIPANTS, `Máximo ${MAX_PARTICIPANTS} participantes: si son más, divide el grupo en dos solicitudes.`),
  notes: z.string().max(500, 'Máximo 500 caracteres.'),
})
type Values = z.input<typeof schema>

/** RF10: formulario de solicitud de capacitación (con su confirmación). Envía un TrainingRequestPayload (JSON) al servicio. */
export function TrainingRequestForm({ showCancel }: { showCancel?: boolean }) {
  const { user } = useAuth()
  if (user?.userType === 'Estudiante') {
    return (
      <div className="flex flex-wrap items-center gap-4 rounded-xl bg-tint p-4">
        <Upecito expression="pensando" className="w-20" label="Upecito" />
        <p className="min-w-48 flex-1">Tu cuenta de estudiante no tiene acceso a las solicitudes de capacitación. Un docente o administrativo puede solicitar una para tu grupo.</p>
      </div>
    )
  }
  return <RequestFields showCancel={showCancel} />
}

function RequestFields({ showCancel }: { showCancel?: boolean }) {
  const { user } = useAuth()
  const administrative = isAdministrative(user)
  const [done, setDone] = useState<TrainingRequest | null>(null)
  const rules = useRules()
  const lines = useQuery({ queryKey: qk.trainingLines(true), queryFn: () => services.training.listLines(true) })
  const { register, handleSubmit, formState: { errors }, reset } = useForm<Values, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { modality: 'Presencial', lineId: '', date: '', time: '', objective: '', group: '', participants: 10, notes: '' },
  })
  const requester = useRequesterData(user)
  const [accept, setAccept] = useState(false)
  const [acceptError, setAcceptError] = useState(false)

  const submit = useAction((p: TrainingRequestPayload) => services.training.submitRequest(user!.id, p), {
    success: 'Solicitud enviada correctamente.',
    invalidate: ['requests', 'trainingRequests', 'stats'],
    onSuccess: setDone,
  })

  if (done) {
    return (
      <div className="py-6 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-brand-100 text-brand-700"><Icon name="check-circle" size={30} /></span>
        <h2 className="mt-4 text-2xl font-extrabold">¡Solicitud enviada!</h2>
        <p className="mt-2 text-ink-soft">Radicado <strong className="font-mono">{done.id}</strong> · estado <strong>Pendiente</strong></p>
        <p className="mt-3 text-sm text-ink-soft">{done.lineName} · {done.modality} · {fmt(done.date, "d 'de' MMMM")}, {fmtTime(done.time)}</p>
        <p className="mt-2 text-xs text-ink-soft">El personal de la Biblioteca la revisará y te notificaremos la decisión.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button to="/mi-espacio/solicitudes">Ver Mis solicitudes</Button>
          <Button variant="soft" onClick={() => { setDone(null); reset(); requester.reset(); setAccept(false) }}>Hacer otra solicitud</Button>
        </div>
      </div>
    )
  }

  return (
    <form
      onSubmit={handleSubmit(
        (v) => {
          if (!accept) return setAcceptError(true)
          if (!requester.valid) return
          submit.mutate({ ...(v as TrainingRequestPayload), requester: requester.data })
        },
        () => !accept && setAcceptError(true),
      )}
      className="grid gap-5 sm:grid-cols-2"
      noValidate
    >
      <FormField label="Modalidad" required error={errors.modality?.message}>
        {(p) => <Select {...p} {...register('modality')} invalid={p['aria-invalid']}>{modalities.map((m) => <option key={m}>{m}</option>)}</Select>}
      </FormField>
      <FormField label="Línea de formación" required error={errors.lineId?.message}>
        {(p) => (
          <QueryBoundary query={lines}>
            {(list) => (
              <Select {...p} {...register('lineId')} invalid={p['aria-invalid']}>
                <option value="">Selecciona una línea…</option>
                {list.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </Select>
            )}
          </QueryBoundary>
        )}
      </FormField>
      <FormField label="Fecha deseada" hint={rules.data && `Anticipación mínima: ${rules.data.min_notice_days} días hábiles.`} required error={errors.date?.message}>
        {(p) => <Input {...p} type="date" min={daysFromToday(1)} {...register('date')} invalid={p['aria-invalid']} />}
      </FormField>
      <FormField label="Hora deseada" required error={errors.time?.message}>
        {(p) => <Input {...p} type="time" {...register('time')} invalid={p['aria-invalid']} />}
      </FormField>
      <FormField label={administrative ? 'Dependencia o equipo de trabajo' : 'Grupo o asignatura'} required error={errors.group?.message}>
        {(p) => <Input {...p} {...register('group')} invalid={p['aria-invalid']} placeholder={administrative ? 'Ej.: Oficina de Talento Humano' : 'Ej.: Seminario de investigación'} />}
      </FormField>
      <FormField label="Número estimado de participantes" required error={errors.participants?.message}>
        {(p) => <Input {...p} type="number" min={1} max={MAX_PARTICIPANTS} {...register('participants')} invalid={p['aria-invalid']} />}
      </FormField>
      <FormField label="Objetivo o motivo de la capacitación" required error={errors.objective?.message} className="sm:col-span-2">
        {(p) => <Textarea {...p} {...register('objective')} invalid={p['aria-invalid']} placeholder="¿Qué quieren aprender o lograr?" />}
      </FormField>
      <FormField label="Novedades" hint="Opcional: algo que la Biblioteca deba saber (máximo 500 caracteres)." error={errors.notes?.message} className="sm:col-span-2">
        {(p) => <Textarea {...p} {...register('notes')} invalid={p['aria-invalid']} rows={2} maxLength={500} placeholder="Ej.: varios participantes son de la sede Aguachica" />}
      </FormField>
      <div className="sm:col-span-2">
        <h3 className="mb-1 font-bold">Tus datos</h3>
        <p className="mb-3 text-sm text-ink-soft">Vienen de tu perfil. Si corriges algo, el cambio queda solo en esta solicitud.</p>
        <RequesterDataFields value={requester.data} onChange={requester.setData} phoneError={requester.phoneError} />
      </div>
      <div className="sm:col-span-2">
        <TermsCheck checked={accept} onChange={(v) => { setAccept(v); setAcceptError(false) }} error={acceptError} />
      </div>
      <div className="flex flex-wrap gap-3 sm:col-span-2">
        <Button type="submit" icon="send" loading={submit.isPending}>Enviar solicitud</Button>
        {showCancel && <Button to="/capacitaciones" variant="ghost">Cancelar</Button>}
      </div>
    </form>
  )
}
