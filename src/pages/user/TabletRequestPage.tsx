import { useRules } from '@/hooks/useRules'
import { useState } from 'react'
import type { TabletLoan, TabletNextSlot } from '@/types'
import { NoTabletsAvailable } from '@/services/contracts'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardHeading } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { FormField, Input, Select } from '@/components/ui/FormField'
import { LoadingState } from '@/components/ui/States'
import { useAuth } from '@/context/AuthContext'
import { useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { addDaysISO, fmt, fmtTime, today } from '@/utils/dates'
import { cn } from '@/utils/misc'
import { RequesterDataFields, useRequesterData } from '@/components/domain/RequesterDataFields'
import { TabletConditionsList, useTabletConditions } from '@/components/domain/TabletConditions'

/** Condiciones de respaldo de este formulario mientras la Biblioteca no publique `condiciones-tablets`. */
const conditions = [
  'Uso exclusivo dentro del campus para fines académicos.',
  'Eliges la duración del préstamo; la devolución es el mismo día, a la hora indicada.',
  'La tablet concreta se asigna al recogerla en el mostrador, con tu carné o tu correo institucional activo.',
  'Si no la recoges poco después de la hora de inicio, el préstamo se cancela solo y te avisamos por correo.',
  'Estar a paz y salvo en el sistema bibliotecario. Los retrasos generan recordatorios y novedades.',
]



/** HU-22: préstamo de tablet por horas. La hora de inicio es libre (cada 30 minutos) dentro del horario de la Biblioteca. */
export default function TabletRequestPage() {
  const { user } = useAuth()
  const [date, setDate] = useState('')
  const rules = useRules()
  const defaultHours = rules.data?.tablet_loan_hours ?? 3
  const maxHours = rules.data?.tablet_max_loan_hours ?? 4
  const maxDays = rules.data?.tablet_max_days_ahead ?? 7
  const [selectedHours, setHours] = useState<number>()
  const hours = Math.min(selectedHours ?? defaultHours, maxHours)
  const [start, setStart] = useState('')
  const [accept, setAccept] = useState(false)
  const requester = useRequesterData(user)
  const { official } = useTabletConditions(conditions)
  const [done, setDone] = useState<TabletLoan | null>(null)
  const [next, setNext] = useState<TabletNextSlot[] | null>(null)

  const slots = useQuery({ queryKey: ['loans', 'availability', date, hours], queryFn: () => services.tablets.availability(date, hours), enabled: !!date })
  const chosen = slots.data?.slots.find((s) => s.start === start)

  const request = useAction(() => services.tablets.requestLoan(user!.id, { date, start, hours, requester: requester.data }), {
    success: 'Tablet reservada.',
    invalidate: ['loans', 'requests'],
    onSuccess: (l) => { setNext(null); setDone(l) },
    // Sin tablets libres (409): se ofrecen las siguientes horas con equipos.
    onError: (e) => {
      if (e instanceof NoTabletsAvailable) {
        setNext(e.nextSlots)
        void slots.refetch()
        return false
      }
    },
  })
  const pickNext = (s: TabletNextSlot) => { setDate(s.date); setStart(s.start); setNext(null) }

  if (done) {
    return (
      <Card className="mx-auto max-w-xl text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-brand-100 text-brand-700"><Icon name="check-circle" size={30} /></span>
        <h1 className="mt-4 text-2xl font-extrabold">¡Tablet reservada!</h1>
        <p className="mt-2 text-ink-soft">Radicado <strong className="font-mono">{done.id}</strong></p>
        <p className="mt-3 text-sm text-ink-soft first-letter:uppercase">{fmt(done.date, "EEEE d 'de' MMMM")} · {fmtTime(done.start)} – {fmtTime(done.end)}</p>
        <p className="mt-3 rounded-xl bg-tint p-3 text-sm">La tablet <strong>se asigna al recogerla</strong> en el mostrador con tu carné. Recógela a la hora de inicio y devuélvela antes de las <strong>{fmtTime(done.end)}</strong>. {rules.data && `Tienes ${rules.data.tablet_pickup_minutes} minutos para recogerla. `}Si no la recoges a tiempo, el préstamo se cancela solo y te avisamos por correo.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button to="/mi-espacio/solicitudes">Ver Mis solicitudes</Button>
          <Button variant="soft" onClick={() => { setDone(null); setStart(''); setAccept(false) }}>Hacer otra reserva</Button>
        </div>
      </Card>
    )
  }

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Préstamo de tablets', to: '/tablets' }, { label: 'Solicitar tablet' }]}
        title="Solicitar una tablet"
        description="Elige la fecha, cuántas horas la necesitas y la hora de inicio. Te mostramos cuántos equipos quedan libres antes de confirmar."
      />
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Card data-upecito="fecha">
            <CardHeading icon="calendar" title="1. Fecha, duración y hora" />
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Fecha" hint={`Para hoy o hasta dentro de ${maxDays} días.`}>{(p) => <Input {...p} type="date" min={today()} max={addDaysISO(today(), maxDays)} value={date} onChange={(e) => { setDate(e.target.value); setStart(''); setNext(null) }} />}</FormField>
              <FormField label="Duración">
                {(p) => (
                  <Select {...p} value={hours} onChange={(e) => { setHours(Number(e.target.value)); setStart('') }}>
                    {Array.from({ length: maxHours }, (_, i) => i + 1).map((h) => <option key={h} value={h}>{h} hora{h === 1 ? '' : 's'}{h === defaultHours ? ' (recomendado)' : ''}</option>)}
                  </Select>
                )}
              </FormField>
            </div>
            {date && (
              <div className="mt-5">
                {slots.isLoading ? <LoadingState label="Consultando disponibilidad…" /> : slots.isError ? (
                  <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{slots.error instanceof Error ? slots.error.message : 'No se pudo consultar la disponibilidad.'}</p>
                ) : !slots.data?.slots.length ? (
                  <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">No hay horas disponibles ese día para un préstamo de {hours} hora{hours === 1 ? '' : 's'} (día sin servicio, horario terminado o fuera del horario). Elige otra fecha o una duración más corta.</p>
                ) : (
                  <>
                    <p className="mb-2 text-sm font-semibold">Hora de inicio</p>
                    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3" aria-label="Horas de inicio del día">
                      {slots.data.slots.map((s) => {
                        const disabled = s.available < 1
                        return (
                          <li key={s.start}>
                            <button type="button" disabled={disabled} aria-pressed={start === s.start} onClick={() => setStart(s.start)} className={cn('flex w-full flex-col items-start rounded-xl px-3 py-2 text-left text-sm font-bold disabled:cursor-not-allowed', start === s.start ? 'bg-lime ring-2 ring-brand-700' : disabled ? 'bg-slate-100 text-slate-400' : 'bg-emerald-100 text-brand-900 hover:bg-emerald-200')}>
                              {fmtTime(s.start)} – {fmtTime(s.end)}
                              <span className="text-xs font-semibold">{disabled ? 'Sin equipos' : `${s.available} disponible${s.available === 1 ? '' : 's'}`}</span>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </>
                )}
              </div>
            )}
          </Card>

          {next && (
            <Card className="border-amber-300 bg-amber-50/60">
              <CardHeading icon="clock" title="No quedan tablets a esa hora" subtitle="Estas son las siguientes horas con equipos libres." />
              {next.length === 0 ? <p className="text-sm text-ink-soft">No encontramos horas libres en los próximos días.</p> : (
                <ul className="grid gap-2 sm:grid-cols-3">
                  {next.map((s) => (
                    <li key={`${s.date}${s.start}`}>
                      <button type="button" onClick={() => pickNext(s)} className="flex w-full flex-col rounded-xl bg-white px-3 py-2 text-left text-sm font-bold shadow-sm hover:ring-2 hover:ring-brand-600">
                        <span className="first-letter:uppercase">{fmt(s.date, "EEE d 'de' MMM")}</span>
                        <span className="text-brand-700">{fmtTime(s.start)} – {fmtTime(s.end)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}

          <Card data-upecito="confirmar">
            <CardHeading icon="tablet" title="2. Confirma tu reserva" />
            <div className="rounded-xl border-l-4 border-tablets bg-tint p-3 text-sm">
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">Préstamo seleccionado</p>
              <p className={cn('font-semibold first-letter:uppercase', !(date && start) && 'font-normal text-ink-soft')}>
                {date && start ? `${fmt(date, "EEEE d 'de' MMMM")}, ${fmtTime(start)} – ${fmtTime(chosen?.end ?? start)} (${hours} h)` : 'Elige la fecha, la duración y una hora con equipos disponibles'}
              </p>
              <p className="mt-1 text-xs text-ink-soft">La tablet se asigna al recogerla.</p>
            </div>
            <div className="mt-5">
              <h3 className="mb-1 font-bold">Tus datos</h3>
              <p className="mb-3 text-sm text-ink-soft">Vienen de tu perfil. Si corriges algo, el cambio queda solo en este préstamo.</p>
              <RequesterDataFields value={requester.data} onChange={requester.setData} phoneError={requester.phoneError} />
            </div>
            <label className="mt-5 flex gap-3 text-sm">
              <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-brand-700" />
              <span>Acepto las condiciones de uso del préstamo de tablets.</span>
            </label>
            <Button className="mt-5" icon="check" loading={request.isPending} disabled={!date || !start || !accept || !requester.valid} onClick={() => request.mutate(undefined)}>Reservar tablet</Button>
          </Card>
        </div>

        <Card className="h-fit" data-upecito="condiciones">
          <CardHeading icon="info" title="Condiciones de uso" subtitle={official ? 'Publicadas por la Biblioteca' : 'Las oficiales las publica la Biblioteca'} />
          <TabletConditionsList fallback={conditions} />
        </Card>
      </div>
    </>
  )
}
