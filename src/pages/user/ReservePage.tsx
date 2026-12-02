import { useRules } from '@/hooks/useRules'
import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import type { Reservation, SupportResource } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardHeading } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { FormField, Input, Select, Textarea } from '@/components/ui/FormField'
import { EmptyState, LoadingState, QueryBoundary } from '@/components/ui/States'
import { SpaceCard } from '@/components/domain/SpaceCard'
import { RequesterDataFields, TermsCheck, useRequesterData } from '@/components/domain/RequesterDataFields'
import { useAuth } from '@/context/AuthContext'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { SPACE_SLOTS, slotKey } from '@/config/schedule'
import { spacePurposes } from '@/config/spacePurposes'
import { fmt, fmtTime, mondayOf, today } from '@/utils/dates'
import { canReserveSpaces, cn, errorCodeOf } from '@/utils/misc'

/** Recursos de apoyo que se pueden pedir con la reserva (`support_resources`). */
const SUPPORT_RESOURCES: { value: SupportResource; label: string }[] = [
  { value: 'LAPTOP', label: 'Portátil' },
  { value: 'HDMI', label: 'Cable HDMI' },
  { value: 'NETWORK_CABLE', label: 'Cable de red' },
  { value: 'MOUSE', label: 'Mouse' },
  { value: 'MARKERS', label: 'Marcadores' },
]

/** RF18: espacio → fecha → disponibilidad → horario → datos → confirmación (validando disponibilidad). */
export default function ReservePage() {
  const { user } = useAuth()
  const rules = useRules()
  const qc = useQueryClient()
  const [params] = useSearchParams()
  const [spaceId, setSpaceId] = useState(params.get('space') ?? '')
  const [date, setDate] = useState(params.get('date') ?? '')
  const [slot, setSlot] = useState(params.get('start') && params.get('end') ? slotKey(params.get('start')!, params.get('end')!) : '')
  const [done, setDone] = useState<Reservation | null>(null)
  const [conflict, setConflict] = useState(false)
  const [resources, setResources] = useState<SupportResource[]>([])
  const [accept, setAccept] = useState(false)
  const [acceptError, setAcceptError] = useState(false)
  const requester = useRequesterData(user)

  const spaces = useQuery({ queryKey: qk.spaces, queryFn: () => services.spaces.list(), select: (list) => list.filter((s) => s.status === 'Activo') })
  const space = spaces.data?.find((s) => s.id === spaceId)
  useEffect(() => {
    if (!spaces.data || space) return
    setSpaceId(spaces.data[0]?.id ?? '')
    if (spaceId) setSlot('')
  }, [spaces.data, space, spaceId])

  const weekStart = date ? mondayOf(date) : ''
  const week = useQuery({ queryKey: qk.week(spaceId, weekStart), queryFn: () => services.spaces.getWeek(spaceId, weekStart), enabled: !!space && !!date })
  // Si la franja elegida deja de estar libre (p. ej. otra persona la reservó), se limpia.
  useEffect(() => {
    if (week.data) setSlot((s) => (week.data[date]?.[s] === 'Disponible' ? s : ''))
  }, [week.data, date])

  // HU-18: si ese día no tiene franjas libres, o la franja elegida se ocupó mientras se llenaba el formulario, se ofrecen alternativas.
  const dayFull = !!week.data?.[date] && SPACE_SLOTS.every(([s, e]) => week.data![date][slotKey(s, e)] !== 'Disponible')
  const showAlternatives = !!space && !!date && (dayFull || conflict)
  const alternatives = useQuery({ queryKey: qk.alternatives(spaceId, date), queryFn: () => services.spaces.suggestAlternatives(spaceId, date, 4), enabled: showAlternatives })
  useEffect(() => setConflict(false), [spaceId, date])
  const pickAlternative = (a: { date: string; start: string; end: string }) => { setConflict(false); setDate(a.date); setSlot(slotKey(a.start, a.end)) }

  const schema = z.object({
    purpose: z.string().min(1, 'Selecciona el propósito.'),
    // La capacidad ya no limita: el número de asistentes es informativo.
    attendees: z.coerce.number<number>({ message: 'Escribe un número.' }).int().min(1, 'Mínimo 1 asistente.'),
    notes: z.string().max(500, 'Máximo 500 caracteres.'),
  })
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { purpose: '', attendees: 2, notes: '' } })

  const reserve = useAction(
    (v: z.output<typeof schema>) => {
      const [start, end] = slot.split('-')
      return services.spaces.createReservation(user!.id, { spaceId, date, start, end, purpose: v.purpose, attendees: v.attendees, notes: v.notes, supportResources: resources, requester: requester.data })
    },
    {
      success: 'Solicitud de reserva enviada.',
      invalidate: ['reservations', 'requests', 'week', 'month'],
      onSuccess: setDone,
      // Solo un choque de horario ofrece alternativas; TOO_SOON, OUT_OF_SCHEDULE, PAST_DATE… muestran el mensaje del backend.
      onError: (e) => {
        if (errorCodeOf(e) === 'SCHEDULE_CONFLICT') {
          setConflict(true)
          void qc.invalidateQueries({ queryKey: ['week'] })
        }
      },
    },
  )

  if (user && !canReserveSpaces(user)) {
    return <EmptyState icon="door-open" title="Los espacios los reservan docentes y administrativos" description="Como estudiante puedes consultar la disponibilidad, pero la reserva la hace un docente o un administrativo." action={<Button to="/espacios">Ver disponibilidad</Button>} />
  }

  if (done) {
    return (
      <Card className="mx-auto max-w-xl text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-brand-100 text-brand-700"><Icon name="check-circle" size={30} /></span>
        <h1 className="mt-4 text-2xl font-extrabold">¡Solicitud de reserva enviada!</h1>
        <p className="mt-2 text-ink-soft">Radicado <strong className="font-mono">{done.id}</strong> · estado <strong>Pendiente</strong> de aprobación</p>
        <p className="mt-3 text-sm text-ink-soft">{done.spaceName} · {fmt(done.date, "EEEE d 'de' MMMM")} · {fmtTime(done.start)} – {fmtTime(done.end)}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button to="/mi-espacio/reservas">Ver mis reservas</Button>
          <Button variant="soft" onClick={() => { setDone(null); setSlot(''); form.reset(); setResources([]); setAccept(false); requester.reset() }}>Hacer otra reserva</Button>
        </div>
      </Card>
    )
  }

  const dayCells = week.data?.[date]
  const { errors } = form.formState

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Espacios', to: '/espacios' }, { label: 'Reservar espacio' }]}
        title="Reservar un espacio"
        description={rules.data ? `Solicita la reserva con ${rules.data.min_notice_days} días hábiles de anticipación. Puedes cancelar hasta ${rules.data.cancel_min_hours} horas antes.` : 'Elige el espacio, la fecha y una franja disponible. La Biblioteca revisará tu solicitud.'}
      />

      <div className="space-y-6">
        <Card data-upecito="espacio">
          <CardHeading title="1. Espacio" />
          <QueryBoundary query={spaces}>
            {(list) => (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((s) => <SpaceCard key={s.id} space={s} selected={s.id === spaceId} onSelect={() => { setSpaceId(s.id); setSlot('') }} />)}
              </div>
            )}
          </QueryBoundary>
        </Card>

        <Card data-upecito="horario">
          <CardHeading title="2. Fecha y horario" subtitle={space ? `${space.name} · ${space.openTime && space.closeTime ? `${fmtTime(space.openTime)} – ${fmtTime(space.closeTime)}` : 'Horario sin configurar'}` : undefined} />
          <FormField label="Fecha" className="max-w-xs">
            {(p) => <Input {...p} type="date" min={today()} value={date} onChange={(e) => { setDate(e.target.value); setSlot('') }} />}
          </FormField>
          {date && (
            <div className="mt-5">
              {week.isLoading ? <LoadingState label="Consultando disponibilidad…" /> : (
                <ul className="grid gap-2 sm:grid-cols-3" aria-label="Franjas del día">
                  {SPACE_SLOTS.map(([s, e]) => {
                    const key = slotKey(s, e)
                    const state = dayCells?.[key] ?? 'Cerrado'
                    const free = state === 'Disponible'
                    return (
                      <li key={key}>
                        <button type="button" disabled={!free} aria-pressed={slot === key} onClick={() => setSlot(key)} className={cn('flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm font-bold transition-colors disabled:cursor-not-allowed', slot === key ? 'bg-lime ring-2 ring-brand-700' : free ? 'bg-emerald-100 text-brand-900 hover:bg-emerald-200' : state === 'Reservado' ? 'bg-ink text-white' : 'bg-slate-100 text-slate-400')}>
                          {s} – {e}
                          <span className="text-xs font-semibold">{slot === key ? 'Seleccionado' : state === 'Cerrado' ? 'No disponible' : state}</span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          )}
        </Card>

        {showAlternatives && (
          <Card className="border-amber-300 bg-amber-50/60">
            <CardHeading icon="clock" title="Horarios alternativos" subtitle={conflict ? 'La franja elegida ya no está disponible. Estas son las próximas franjas libres.' : 'No quedan franjas libres ese día. Estas son las próximas disponibles.'} />
            {alternatives.isLoading ? <LoadingState label="Buscando franjas…" /> : (alternatives.data ?? []).length === 0 ? (
              <p className="text-sm text-ink-soft">No encontramos franjas libres en los próximos días.</p>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2">
                {alternatives.data!.map((a) => (
                  <li key={`${a.date}${a.start}`}>
                    <button type="button" onClick={() => pickAlternative(a)} className="flex w-full items-center justify-between rounded-xl bg-white px-4 py-3 text-left text-sm font-bold shadow-sm hover:ring-2 hover:ring-brand-600">
                      <span className="first-letter:uppercase">{fmt(a.date, "EEE d 'de' MMM")}</span>
                      <span className="text-brand-700">{a.start} – {a.end}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}

        <Card data-upecito="detalles">
          <CardHeading title="3. Detalles de la actividad" />
          <form
            onSubmit={form.handleSubmit(
              (v) => {
                if (!accept) return setAcceptError(true)
                if (!requester.valid || !space || !date || !slot) return
                reserve.mutate(v)
              },
              () => !accept && setAcceptError(true),
            )}
            className="grid gap-5 sm:grid-cols-2"
            noValidate
          >
            <FormField label="Propósito de la actividad" required error={errors.purpose?.message}>
              {(p) => (
                <Select {...p} {...form.register('purpose')} invalid={p['aria-invalid']}>
                  <option value="">Selecciona…</option>
                  {spacePurposes.map((x) => <option key={x}>{x}</option>)}
                </Select>
              )}
            </FormField>
            <FormField label="Número de asistentes" required error={errors.attendees?.message} hint={space ? `Informativo. Capacidad de referencia: ${space.capacity} personas.` : undefined}>
              {(p) => <Input {...p} type="number" {...form.register('attendees')} invalid={p['aria-invalid']} />}
            </FormField>
            <fieldset className="sm:col-span-2">
              <legend className="mb-1.5 text-sm font-semibold">Recursos de apoyo <span className="font-normal text-ink-soft">(opcional)</span></legend>
              <div className="flex flex-wrap gap-2">
                {SUPPORT_RESOURCES.map((r) => {
                  const on = resources.includes(r.value)
                  return (
                    <label key={r.value} className={cn('flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors', on ? 'border-brand-700 bg-brand-50 text-brand-800' : 'border-line-strong/50 bg-white text-ink-soft hover:bg-tint')}>
                      <input type="checkbox" checked={on} onChange={() => setResources(on ? resources.filter((x) => x !== r.value) : [...resources, r.value])} className="size-4 accent-brand-700" />
                      {r.label}
                    </label>
                  )
                })}
              </div>
            </fieldset>
            <FormField label="Novedades" hint="Opcional: algo que la Biblioteca deba saber (máximo 500 caracteres)." error={errors.notes?.message} className="sm:col-span-2">
              {(p) => <Textarea {...p} rows={2} maxLength={500} {...form.register('notes')} invalid={p['aria-invalid']} placeholder="Ej.: necesitamos el video beam encendido desde las 7:45" />}
            </FormField>
            <div className="sm:col-span-2">
              <h3 className="mb-1 font-bold">Tus datos</h3>
              <p className="mb-3 text-sm text-ink-soft">Vienen de tu perfil. Si corriges algo, el cambio queda solo en esta reserva.</p>
              <RequesterDataFields value={requester.data} onChange={requester.setData} phoneError={requester.phoneError} />
            </div>
            <div className="rounded-xl bg-tint p-4 text-sm sm:col-span-2">
              <p className="font-semibold">Resumen</p>
              <p className="text-ink-soft">{space?.name ?? 'Sin espacio'} · {date ? fmt(date, "EEEE d 'de' MMMM") : 'sin fecha'} · {slot ? slot.replace('-', ' – ') : 'sin franja'}</p>
            </div>
            <div className="sm:col-span-2">
              <TermsCheck checked={accept} onChange={(v) => { setAccept(v); setAcceptError(false) }} error={acceptError} />
            </div>
            <div className="flex flex-wrap gap-3 sm:col-span-2">
              <Button type="submit" icon="check" loading={reserve.isPending} disabled={!space || !date || !slot}>Confirmar reserva</Button>
              <Button to="/espacios" variant="ghost">Cancelar</Button>
            </div>
          </form>
        </Card>
      </div>
    </>
  )
}
