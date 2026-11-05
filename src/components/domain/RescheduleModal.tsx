import { useEffect, useMemo, useState } from 'react'
import type { Appointment } from '@/types'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { FormField, Textarea } from '@/components/ui/FormField'
import { LoadingState } from '@/components/ui/States'
import { Legend, WeekGrid, WeekNav } from '@/components/calendar/WeekGrid'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { ALL_ADVISORY_TIMES, WEEK_DAYS } from '@/config/schedule'
import { addDaysISO, fmt, fmtTime, mondayOf, today } from '@/utils/dates'

interface Props {
  appointment: Appointment | null
  onClose: () => void
  /** HU-15: lo hace el personal desde la agenda (pide un motivo opcional y avisa al solicitante). */
  asStaff?: boolean
  onDone?: () => void
}

/** HU-14: reprogramar una asesoría eligiendo otra franja disponible del mismo tema. */
export function RescheduleModal({ appointment, onClose, asStaff, onDone }: Props) {
  const [week, setWeek] = useState(mondayOf(today()))
  const [slot, setSlot] = useState<{ date: string; time: string } | null>(null)
  const [reason, setReason] = useState('')
  const topicId = appointment?.topicId

  useEffect(() => setSlot(null), [appointment?.id, week])
  useEffect(() => {
    setReason('')
    if (appointment) setWeek(mondayOf(appointment.date < today() ? today() : appointment.date))
  }, [appointment?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const slots = useQuery({ queryKey: qk.slots(topicId ?? '', week), queryFn: () => services.advisory.getSlots(topicId!, week), enabled: !!topicId })
  const days = useMemo(() => Array.from({ length: WEEK_DAYS }, (_, i) => addDaysISO(week, i)), [week])

  const save = useAction((s: { date: string; time: string }) => (asStaff ? services.advisory.rescheduleAsStaff(appointment!.id, s, reason.trim()) : services.advisory.reschedule(appointment!.id, s)), {
    success: asStaff ? 'Fecha y hora cambiadas. Se avisó al solicitante.' : 'Asesoría reprogramada. Te enviamos la confirmación.',
    invalidate: ['appointments', 'agenda', 'requests', 'slots', 'month'],
    onSuccess: () => { onClose(); onDone?.() },
  })

  return (
    <Modal
      open={!!appointment}
      size="lg"
      title={asStaff ? 'Cambiar fecha y hora' : 'Reprogramar asesoría'}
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
        <p className="text-sm text-ink-soft">{asStaff ? 'Elige una franja libre del mismo tema. El solicitante recibirá el aviso del cambio.' : 'Elige una franja disponible. Solo puedes reprogramar hasta el tiempo mínimo antes de la sesión.'}</p>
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
      {asStaff && (
        <FormField label="Motivo del cambio (opcional)" className="mt-4" hint="Se incluye en el aviso al solicitante.">
          {(p) => <Textarea {...p} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ej.: el facilitador tiene una capacitación a esa hora." />}
        </FormField>
      )}
      {asStaff && !topicId && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">No se pudo identificar el tema de la cita para consultar sus franjas.</p>}
    </Modal>
  )
}
