import { useEffect, useState } from 'react'
import { parseISO } from 'date-fns'
import type { Appointment } from '@/types'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { FormField, Input, Select } from '@/components/ui/FormField'
import { useAction } from '@/hooks/useData'
import { services } from '@/services'
import { advisoryRequestTimes } from '@/config/schedule'
import { addDaysISO, fmt, fmtTime, today } from '@/utils/dates'

interface Props {
  appointment: Appointment | null
  onClose: () => void
  /** Recibe la NUEVA solicitud: reprogramar cancela la actual y crea otra Pendiente. */
  onDone?: (created: Appointment) => void
}

/**
 * HU-14: reprogramar una asesoría. Se propone otra fecha y hora deseadas; la solicitud actual se cancela y se crea
 * una nueva que la Biblioteca debe aprobar otra vez. Aplica el mismo plazo que la cancelación.
 */
export function RescheduleModal({ appointment, onClose, onDone }: Props) {
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  useEffect(() => { setDate(''); setTime('') }, [appointment?.id])

  const sunday = !!date && parseISO(date).getDay() === 0
  const times = advisoryRequestTimes(date ? parseISO(date).getDay() : undefined)
  const save = useAction((t: { date: string; time: string }) => services.advisory.reschedule(appointment!.id, t), {
    success: (n) => `Solicitud reprogramada. Tu nuevo radicado es ${n.id}.`,
    invalidate: ['appointments', 'requests', 'advisoryInbox'],
    onSuccess: (n) => { onClose(); onDone?.(n) },
  })

  const current = appointment && (appointment.date ? `${fmt(appointment.date, "EEEE d 'de' MMMM")}, ${fmtTime(appointment.time)}` : `deseada ${fmt(appointment.desiredDate, "EEEE d 'de' MMMM")}, ${fmtTime(appointment.desiredTime)}`)

  return (
    <Modal
      open={!!appointment}
      title="Reprogramar asesoría"
      description={appointment ? `${appointment.topicName} · ${current}` : undefined}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Volver</Button>
          <Button icon="check" disabled={!date || !time || sunday} loading={save.isPending} onClick={() => save.mutate({ date, time })}>Enviar nueva fecha</Button>
        </>
      }
    >
      <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Tu solicitud actual se cancela y se crea una nueva, con otro radicado, que la Biblioteca debe aprobar de nuevo. Una asesoría aprobada solo se reprograma hasta el plazo mínimo antes de la sesión.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Nueva fecha deseada" required error={sunday ? 'Los domingos la Biblioteca no atiende.' : undefined}>
          {(p) => <Input {...p} type="date" min={addDaysISO(today(), 1)} value={date} onChange={(e) => { setDate(e.target.value); setTime('') }} />}
        </FormField>
        <FormField label="Nueva hora deseada" required>
          {(p) => (
            <Select {...p} value={time} disabled={sunday} onChange={(e) => setTime(e.target.value)}>
              <option value="">Selecciona…</option>
              {times.map((t) => <option key={t} value={t}>{fmtTime(t)}</option>)}
            </Select>
          )}
        </FormField>
      </div>
    </Modal>
  )
}
