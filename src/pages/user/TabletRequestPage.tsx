import { useState } from 'react'
import { useQueries } from '@tanstack/react-query'
import { parseISO } from 'date-fns'
import type { TabletLoan } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardHeading } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { FormField, Input } from '@/components/ui/FormField'
import { useAuth } from '@/context/AuthContext'
import { qk, useAction } from '@/hooks/useData'
import { services } from '@/services'
import { SPACE_SLOTS, isOfficeSlot, slotKey } from '@/config/schedule'
import { fmt, fmtTime, today } from '@/utils/dates'
import { cn } from '@/utils/misc'

const conditions = [
  'Uso exclusivo dentro del campus para fines académicos.',
  'Tiempo máximo de uso: el de la franja reservada (la devolución es el mismo día).',
  'Debes presentar tu carné institucional o tu correo institucional activo al retirar el equipo.',
  'Estar a paz y salvo en el sistema bibliotecario. Los retrasos generan recordatorios y novedades.',
]

/** HU-22: consulta de disponibilidad y solicitud (reserva) de una tablet para una fecha y franja. */
export default function TabletRequestPage() {
  const { user } = useAuth()
  const [date, setDate] = useState('')
  const [slot, setSlot] = useState('')
  const [accept, setAccept] = useState(false)
  const [done, setDone] = useState<TabletLoan | null>(null)

  const dow = date ? parseISO(date).getDay() : -1
  const slots = SPACE_SLOTS.filter(([s, e]) => isOfficeSlot(dow, s, e))
  const availability = useQueries({
    queries: slots.map(([s, e]) => ({ queryKey: qk.tabletAvailability(date, s, e), queryFn: () => services.tablets.availability(date, s, e), enabled: !!date })),
  })

  const request = useAction(
    () => {
      const [start, end] = slot.split('-')
      return services.tablets.requestLoan(user!.id, { date, start, end })
    },
    { success: 'Tablet reservada.', invalidate: ['loans', 'requests'], onSuccess: setDone },
  )

  if (done) {
    return (
      <Card className="mx-auto max-w-xl text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-brand-100 text-brand-700"><Icon name="check-circle" size={30} /></span>
        <h1 className="mt-4 text-2xl font-extrabold">¡Tablet reservada!</h1>
        <p className="mt-2 text-ink-soft">Radicado <strong className="font-mono">{done.id}</strong></p>
        <p className="mt-3 text-sm text-ink-soft first-letter:uppercase">{fmt(done.date, "EEEE d 'de' MMMM")} · {fmtTime(done.start)} – {fmtTime(done.end)}</p>
        <p className="mt-3 rounded-xl bg-tint p-3 text-sm">Retírala en el mostrador con tu carné y devuélvela antes de las <strong>{fmtTime(done.end)}</strong>. Te avisaremos si el préstamo vence.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button to="/mi-espacio/solicitudes">Ver Mis solicitudes</Button>
          <Button variant="soft" onClick={() => { setDone(null); setSlot(''); setAccept(false) }}>Hacer otra reserva</Button>
        </div>
      </Card>
    )
  }

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Préstamo de tablets', to: '/tablets' }, { label: 'Solicitar tablet' }]}
        title="Solicitar una tablet"
        description="Elige la fecha y la franja. Te mostramos cuántos equipos quedan disponibles antes de confirmar."
      />
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Card data-upecito="fecha">
            <CardHeading icon="calendar" title="1. Fecha y franja" />
            <FormField label="Fecha" className="max-w-xs">{(p) => <Input {...p} type="date" min={today()} value={date} onChange={(e) => { setDate(e.target.value); setSlot('') }} />}</FormField>
            {date && (
              <div className="mt-5">
                {slots.length === 0 ? (
                  <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">La Biblioteca no atiende ese día. Elige otra fecha.</p>
                ) : (
                  <ul className="grid gap-2 sm:grid-cols-2" aria-label="Franjas del día">
                    {slots.map(([s, e], i) => {
                      const key = slotKey(s, e)
                      const info = availability[i]?.data
                      const free = info ? info.available : null
                      const disabled = free === null || free < 1
                      return (
                        <li key={key}>
                          <button type="button" disabled={disabled} aria-pressed={slot === key} onClick={() => setSlot(key)} className={cn('flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm font-bold disabled:cursor-not-allowed', slot === key ? 'bg-lime ring-2 ring-brand-700' : disabled ? 'bg-slate-100 text-slate-400' : 'bg-emerald-100 text-brand-900 hover:bg-emerald-200')}>
                            {s} – {e}
                            <span className="text-xs font-semibold">{free === null ? 'Consultando…' : free < 1 ? 'Sin equipos' : `${free} disponible${free === 1 ? '' : 's'}`}</span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            )}
          </Card>

          <Card data-upecito="confirmar">
            <CardHeading icon="tablet" title="2. Confirma tu reserva" />
            <div className="rounded-xl border-l-4 border-orange bg-tint p-3 text-sm">
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">Fecha y franja seleccionadas</p>
              <p className={cn('font-semibold first-letter:uppercase', !(date && slot) && 'font-normal text-ink-soft')}>
                {date && slot ? `${fmt(date, "EEEE d 'de' MMMM")}, ${fmtTime(slot.split('-')[0])} – ${fmtTime(slot.split('-')[1])}` : 'Elige la fecha y una franja con equipos disponibles'}
              </p>
            </div>
            <label className="mt-5 flex gap-3 text-sm">
              <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-brand-700" />
              <span>Acepto las condiciones de uso del préstamo de tablets.</span>
            </label>
            <Button className="mt-5" icon="check" loading={request.isPending} disabled={!date || !slot || !accept} onClick={() => request.mutate(undefined)}>Reservar tablet</Button>
          </Card>
        </div>

        <Card className="h-fit" data-upecito="condiciones">
          <CardHeading icon="info" title="Condiciones de uso" subtitle="Texto de ejemplo; las oficiales las define la Biblioteca" />
          <ul className="space-y-2 text-sm text-ink-soft">
            {conditions.map((c) => <li key={c} className="flex gap-2"><Icon name="check-circle" size={16} className="mt-0.5 shrink-0 text-brand-600" />{c}</li>)}
          </ul>
        </Card>
      </div>
    </>
  )
}
