import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import type { Modality, TrainingRequest, TrainingRequestPayload } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { FormField, Input, Select, Textarea } from '@/components/ui/FormField'
import { QueryBoundary } from '@/components/ui/States'
import { useAuth } from '@/context/AuthContext'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { daysFromToday, fmt, fmtTime } from '@/utils/dates'

const modalities: Modality[] = ['Presencial', 'Virtual', 'Híbrida']

const schema = z.object({
  modality: z.enum(['Presencial', 'Virtual', 'Híbrida'], { message: 'Selecciona la modalidad.' }),
  lineId: z.string().min(1, 'Selecciona una línea de formación.'),
  date: z.string().min(1, 'Selecciona la fecha deseada.').refine((d) => d >= daysFromToday(1), 'La fecha debe ser posterior a hoy.'),
  time: z.string().min(1, 'Indica la hora deseada.'),
  objective: z.string().min(10, 'Describe el objetivo o motivo (mínimo 10 caracteres).').max(500, 'Máximo 500 caracteres.'),
  group: z.string().min(2, 'Indica el grupo o la asignatura.'),
  participants: z.coerce.number<number>({ message: 'Escribe un número.' }).int('Debe ser un número entero.').min(1, 'Mínimo 1 participante.').max(100, 'Máximo 100 participantes.'),
})
type Values = z.input<typeof schema>

/** RF10: formulario de solicitud de capacitación. Envía un TrainingRequestPayload (JSON) al servicio. */
export default function TrainingRequestPage() {
  const { user } = useAuth()
  const [done, setDone] = useState<TrainingRequest | null>(null)
  const lines = useQuery({ queryKey: qk.trainingLines(true), queryFn: () => services.training.listLines(true) })
  const { register, handleSubmit, formState: { errors }, reset } = useForm<Values, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { modality: 'Presencial', lineId: '', date: '', time: '', objective: '', group: '', participants: 10 },
  })

  const submit = useAction((p: TrainingRequestPayload) => services.training.submitRequest(user!.id, p), {
    success: 'Solicitud enviada correctamente.',
    invalidate: ['requests', 'trainingRequests'],
    onSuccess: setDone,
  })

  if (done) {
    return (
      <Card className="mx-auto max-w-xl text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-brand-100 text-brand-700"><Icon name="check-circle" size={30} /></span>
        <h1 className="mt-4 text-2xl font-extrabold">¡Solicitud enviada!</h1>
        <p className="mt-2 text-ink-soft">Radicado <strong className="font-mono">{done.id}</strong> · estado <strong>Pendiente</strong></p>
        <p className="mt-3 text-sm text-ink-soft">{done.lineName} · {done.modality} · {fmt(done.date, "d 'de' MMMM")}, {fmtTime(done.time)}</p>
        <p className="mt-2 text-xs text-ink-soft">El personal de la Biblioteca la revisará y te notificaremos la decisión.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button to="/mi-espacio/solicitudes">Ver Mis solicitudes</Button>
          <Button variant="soft" onClick={() => { setDone(null); reset() }}>Hacer otra solicitud</Button>
        </div>
      </Card>
    )
  }

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Capacitaciones', to: '/capacitaciones' }, { label: 'Solicitar capacitación' }]}
        title="Solicitar una capacitación"
        description="Cuéntanos qué necesitas y el equipo del CRAI revisará tu solicitud."
      />
      <Card className="max-w-3xl">
        <form onSubmit={handleSubmit((v) => submit.mutate(v as TrainingRequestPayload))} className="grid gap-5 sm:grid-cols-2" noValidate>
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
          <FormField label="Fecha deseada" required error={errors.date?.message}>
            {(p) => <Input {...p} type="date" min={daysFromToday(1)} {...register('date')} invalid={p['aria-invalid']} />}
          </FormField>
          <FormField label="Hora deseada" required error={errors.time?.message}>
            {(p) => <Input {...p} type="time" {...register('time')} invalid={p['aria-invalid']} />}
          </FormField>
          <FormField label="Grupo o asignatura" required error={errors.group?.message}>
            {(p) => <Input {...p} {...register('group')} invalid={p['aria-invalid']} placeholder="Ej.: Seminario de investigación" />}
          </FormField>
          <FormField label="Número estimado de participantes" required error={errors.participants?.message}>
            {(p) => <Input {...p} type="number" min={1} {...register('participants')} invalid={p['aria-invalid']} />}
          </FormField>
          <FormField label="Objetivo o motivo de la capacitación" required error={errors.objective?.message} className="sm:col-span-2">
            {(p) => <Textarea {...p} {...register('objective')} invalid={p['aria-invalid']} placeholder="¿Qué quieren aprender o lograr?" />}
          </FormField>
          <div className="flex flex-wrap gap-3 sm:col-span-2">
            <Button type="submit" icon="send" loading={submit.isPending}>Enviar solicitud</Button>
            <Button to="/capacitaciones" variant="ghost">Cancelar</Button>
          </div>
        </form>
      </Card>
    </>
  )
}
