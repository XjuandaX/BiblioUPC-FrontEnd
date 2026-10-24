import { useEffect, useMemo, useState } from 'react'
import type { Appointment } from '@/types'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { LoadingState } from '@/components/ui/States'
import { Legend, WeekGrid, WeekNav } from '@/components/calendar/WeekGrid'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { ALL_ADVISORY_TIMES, WEEK_DAYS } from '@/config/schedule'
import { addDaysISO, fmt, fmtTime, mondayOf, today } from '@/utils/dates'

interface Props {
  appointment: Appointment | null
  onClose: () => void
}

/** HU-14: reprogramar una asesoría eligiendo otra franja disponible del mismo tema. */
export function RescheduleModal({ appointment, onClose }: Props) {
  const [week, setWeek] = useState(mondayOf(today()))
  const [slot, setSlot] = useState<{ date: string; time: string } | null>(null)
  const topicId = appointment?.topicId

  useEffect(() => setSlot(null), [appointment?.id, week])

  const slots = useQuery({ queryKey: qk.slots(topicId ?? '', week), queryFn: () => services.advisory.getSlots(topicId!, week), enabled: !!topicId })
  const days = useMemo(() => Array.from({ length: WEEK_DAYS }, (_, i) => addDaysISO(week, i)), [week])

  const save = useAction((s: { date: string; time: string }) => services.advisory.reschedule(appointment!.id, s), {
    success: 'Asesoría reprogramada. Te enviamos la confirmación.',
    invalidate: ['appointments', 'requests', 'slots', 'month'],
    onSuccess: onClose,
  })

  return (
    <Modal
      open={!!appointment}
      size="lg"
      title="Reprogramar asesoría"
      description={appointment ? `${appointment.topicName} · actualmente ${fmt(appointment.date, "EEEE d 'de' MMMM")}, ${fmtTime(appointment.time)}` : undefined}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Volver</Button>
          <Button icon="check" disabled={!slot} loading={save.isPending} onClick={() => slot && save.mutate(slot)}>Confirmar nuevo horario</Button>
        </>
      }
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-soft">Elige una franja disponible. Solo puedes reprogramar hasta el tiempo mínimo antes de la sesión.</p>
        <WeekNav label={`${fmt(week, 'd')} al ${fmt(addDaysISO(week, WEEK_DAYS - 1), "d 'de' MMM")}`} onPrev={() => setWeek(addDaysISO(week, -7))} onNext={() => setWeek(addDaysISO(week, 7))} prevDisabled={week <= mondayOf(today())} />
      </div>
      <Legend only={['available', 'occupied', 'closed', 'selected']} />
      <div className="mt-4">
        {slots.isLoading ? (
          <LoadingState label="Consultando franjas…" />
        ) : (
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
        )}
      </div>
      {slot && <p className="mt-4 rounded-xl bg-brand-50 p-3 text-sm font-semibold">Nuevo horario: {fmt(slot.date, "EEEE d 'de' MMMM")}, {fmtTime(slot.time)}</p>}
    </Modal>
  )
}
