import { useMemo, useState } from 'react'
import type { Appointment } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Segmented'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { Modal } from '@/components/ui/Modal'
import { FormField, Textarea } from '@/components/ui/FormField'
import { WeekNav } from '@/components/calendar/WeekGrid'
import { useAuth } from '@/context/AuthContext'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { addDaysISO, fmt, fmtTime, mondayOf, today } from '@/utils/dates'
import { cn } from '@/utils/misc'

function AppointmentModal({ appt, onClose }: { appt: Appointment | null; onClose: () => void }) {
  const [result, setResult] = useState('')
  const [touched, setTouched] = useState(false)
  const save = useAction((r: string) => services.advisory.recordResult(appt!.id, r), {
    success: 'Resultado registrado.',
    invalidate: ['appointments', 'requests'],
    onSuccess: () => { setResult(''); setTouched(false); onClose() },
  })
  const noShow = useAction(() => services.advisory.markNoShow(appt!.id, result), {
    success: 'Inasistencia registrada.',
    invalidate: ['appointments', 'requests'],
    onSuccess: () => { setResult(''); setTouched(false); onClose() },
  })
  const invalid = result.trim().length < 5

  return (
    <Modal
      open={!!appt}
      onClose={onClose}
      title={appt ? `Cita ${appt.id}` : ''}
      description={appt ? `${appt.topicName} · ${fmt(appt.date, "EEEE d 'de' MMMM")}, ${fmtTime(appt.time)}` : undefined}
      footer={appt?.status === 'Agendada' ? (
        <>
          <Button variant="ghost" onClick={onClose}>Cerrar</Button>
          <Button variant="dangerSoft" icon="x-circle" loading={noShow.isPending} onClick={() => noShow.mutate(undefined)}>No asistió</Button>
          <Button icon="check" loading={save.isPending} onClick={() => (invalid ? setTouched(true) : save.mutate(result.trim()))}>Registrar resultado</Button>
        </>
      ) : <Button variant="ghost" onClick={onClose}>Cerrar</Button>}
    >
      {appt && (
        <div className="space-y-4 text-sm">
          <dl className="grid gap-3 sm:grid-cols-2">
            {[['Solicitante', appt.requesterName], ['Programa', appt.requesterProgram], ['Correo', appt.requesterEmail], ['Modalidad', appt.modality]].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-tint p-3"><dt className="text-[11px] font-bold uppercase text-ink-soft">{k}</dt><dd className="break-all font-semibold">{v}</dd></div>
            ))}
          </dl>
          <div><p className="text-[11px] font-bold uppercase text-ink-soft">Necesidad de atención</p><p className="mt-1 border-l-4 border-line pl-3 italic text-ink-soft">“{appt.need}”</p></div>
          {appt.status === 'Agendada' ? (
            <FormField label="Resultado de la atención" required error={touched && invalid ? 'Describe el resultado (mínimo 5 caracteres).' : undefined}>
              {(p) => <Textarea {...p} value={result} onChange={(e) => setResult(e.target.value)} invalid={p['aria-invalid']} placeholder="Temas tratados, recomendaciones, seguimiento…" />}
            </FormField>
          ) : appt.result && (
            <div className="rounded-xl bg-brand-50 p-3"><p className="text-[11px] font-bold uppercase text-brand-700">Resultado registrado</p><p>{appt.result}</p></div>
          )}
        </div>
      )}
    </Modal>
  )
}

/** RF15: agenda diaria y semanal del facilitador. */
export default function FacilitatorAgendaPage() {
  const { user, role } = useAuth()
  const [view, setView] = useState<'dia' | 'semana'>('dia')
  const [day, setDay] = useState(today())
  const [open, setOpen] = useState<Appointment | null>(null)

  const filter = { facilitatorId: role === 'facilitador' ? user?.id : undefined }
  const query = useQuery({ queryKey: qk.appointments(filter), queryFn: () => services.advisory.listAppointments(filter) })

  const monday = mondayOf(day)
  const range = useMemo(() => (view === 'dia' ? [day] : Array.from({ length: 6 }, (_, i) => addDaysISO(monday, i))), [view, day, monday])
  const step = view === 'dia' ? 1 : 7

  return (
    <>
      <PageHeader title="Agenda de asesorías" description="Consulta tus citas, la información de cada solicitante y registra el resultado de la atención." />
      <Card className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Vista" value={view} onChange={setView} options={[{ value: 'dia', label: 'Diaria' }, { value: 'semana', label: 'Semanal' }]} />
        <div className="flex items-center gap-2">
          <Button size="sm" variant="soft" onClick={() => setDay(today())}>Hoy</Button>
          <WeekNav
            label={view === 'dia' ? fmt(day, "EEE d 'de' MMM") : `${fmt(range[0], 'd MMM')} – ${fmt(range[range.length - 1], 'd MMM')}`}
            onPrev={() => setDay(addDaysISO(day, -step))}
            onNext={() => setDay(addDaysISO(day, step))}
          />
        </div>
      </Card>

      <QueryBoundary query={query}>
        {(all) => (
          <div className={cn('grid gap-4', view === 'semana' && 'md:grid-cols-2 xl:grid-cols-3')}>
            {range.map((d) => {
              const items = all.filter((a) => a.date === d && a.status !== 'Cancelada')
              return (
                <Card key={d}>
                  <h2 className="mb-3 text-sm font-extrabold first-letter:uppercase">{fmt(d, "EEEE d 'de' MMMM")}{d === today() && <span className="ml-2 rounded-full bg-lime px-2 py-0.5 text-[10px] font-bold uppercase">Hoy</span>}</h2>
                  {items.length === 0 ? (
                    <EmptyState icon="calendar-days" title="Sin citas" description="No hay citas programadas este día." />
                  ) : (
                    <ul className="space-y-2">
                      {items.map((a) => (
                        <li key={a.id}>
                          <button type="button" onClick={() => setOpen(a)} className="flex w-full items-center gap-3 rounded-xl border border-line/70 p-3 text-left hover:bg-tint">
                            <span className="w-20 shrink-0 whitespace-nowrap text-sm font-extrabold text-brand-700">{fmtTime(a.time)}</span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-bold">{a.requesterName}</span>
                              <span className="block truncate text-xs text-ink-soft">{a.topicName} · {a.modality}</span>
                            </span>
                            <StatusBadge status={a.status} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              )
            })}
          </div>
        )}
      </QueryBoundary>
      <AppointmentModal appt={open} onClose={() => setOpen(null)} />
    </>
  )
}
