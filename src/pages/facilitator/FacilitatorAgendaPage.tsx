import { useMemo, useState } from 'react'
import type { Appointment } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { DataTable } from '@/components/ui/DataTable'
import { ListToolbar, FilterSelect } from '@/components/ui/ListToolbar'
import { Pagination, usePagination } from '@/components/ui/Pagination'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { Modal } from '@/components/ui/Modal'
import { FormField, Textarea } from '@/components/ui/FormField'
import { useAuth } from '@/context/AuthContext'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { addDaysISO, fmt, fmtTime, mondayOf, today } from '@/utils/dates'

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

type Period = 'todas' | 'hoy' | 'semana' | 'proximas' | 'pasadas'

/** RF15: agenda del facilitador como lista paginada. Clic en una cita para ver el detalle y gestionarla. */
export default function FacilitatorAgendaPage() {
  const { user, role } = useAuth()
  const [open, setOpen] = useState<Appointment | null>(null)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('todos')
  const [period, setPeriod] = useState<Period>('todas')
  const [modality, setModality] = useState('todas')

  const filter = { facilitatorId: role === 'facilitador' ? user?.id : undefined }
  const query = useQuery({ queryKey: qk.appointments(filter), queryFn: () => services.advisory.listAppointments(filter) })

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    const monday = mondayOf(today())
    const sunday = addDaysISO(monday, 6)
    const list = (query.data ?? []).filter((a) => {
      if (status !== 'todos' && a.status !== status) return false
      if (modality !== 'todas' && a.modality !== modality) return false
      if (period === 'hoy' && a.date !== today()) return false
      if (period === 'semana' && (a.date < monday || a.date > sunday)) return false
      if (period === 'proximas' && a.date < today()) return false
      if (period === 'pasadas' && a.date >= today()) return false
      return !q || `${a.id} ${a.requesterName} ${a.topicName} ${a.requesterProgram} ${a.requesterEmail}`.toLowerCase().includes(q)
    })
    // Primero las próximas (la más cercana arriba) y luego las pasadas (la más reciente arriba).
    return list.sort((a, b) => {
      const ua = a.date >= today()
      const ub = b.date >= today()
      if (ua !== ub) return ua ? -1 : 1
      const ka = `${a.date}${a.time}`
      const kb = `${b.date}${b.time}`
      return ua ? ka.localeCompare(kb) : kb.localeCompare(ka)
    })
  }, [query.data, search, status, period, modality])

  const pager = usePagination(rows, `${search}|${status}|${period}|${modality}`)

  return (
    <>
      <PageHeader title="Agenda de asesorías" description="Consulta tus citas y haz clic en una para ver la información del solicitante y registrar el resultado de la atención." />
      <Card padded={false} className="p-2 sm:p-4">
        <ListToolbar search={search} onSearch={setSearch} placeholder="Buscar por solicitante, tema, programa o radicado…">
          <FilterSelect label="Estado" value={status} onChange={setStatus} options={[{ value: 'todos', label: 'Estado: todos' }, ...['Agendada', 'Completada', 'Inasistencia', 'Cancelada'].map((v) => ({ value: v, label: v }))]} />
          <FilterSelect label="Periodo" value={period} onChange={(v) => setPeriod(v as Period)} options={[{ value: 'todas', label: 'Periodo: todas' }, { value: 'hoy', label: 'Hoy' }, { value: 'semana', label: 'Esta semana' }, { value: 'proximas', label: 'Próximas' }, { value: 'pasadas', label: 'Pasadas' }]} />
          <FilterSelect label="Modalidad" value={modality} onChange={setModality} options={[{ value: 'todas', label: 'Modalidad: todas' }, { value: 'Presencial', label: 'Presencial' }, { value: 'Virtual', label: 'Virtual' }]} />
        </ListToolbar>

        <QueryBoundary query={query}>
          {() =>
            rows.length === 0 ? (
              <EmptyState icon="calendar-days" title="Sin citas" description="No hay citas con esos filtros o búsqueda." />
            ) : (
              <>
                <DataTable
                  caption="Citas de asesoría"
                  rows={pager.slice}
                  rowKey={(a) => a.id}
                  onRowClick={setOpen}
                  columns={[
                    { header: 'Fecha y hora', cell: (a) => <><p className="font-semibold first-letter:uppercase">{fmt(a.date, 'EEE d MMM')}{a.date === today() && <span className="ml-2 rounded-full bg-lime px-2 py-0.5 text-[10px] font-bold uppercase">Hoy</span>}</p><p className="text-xs text-ink-soft">{fmtTime(a.time)}</p></> },
                    { header: 'Solicitante', cell: (a) => <><p className="font-semibold">{a.requesterName}</p><p className="font-mono text-xs text-ink-soft">#{a.id}</p></> },
                    { header: 'Tema', cell: (a) => a.topicName },
                    { header: 'Modalidad', cell: (a) => a.modality },
                    { header: 'Estado', cell: (a) => <StatusBadge status={a.status} /> },
                  ]}
                />
                <Pagination page={pager.page} pages={pager.pages} total={pager.total} onChange={pager.setPage} />
              </>
            )
          }
        </QueryBoundary>
      </Card>
      <AppointmentModal appt={open} onClose={() => setOpen(null)} />
    </>
  )
}
