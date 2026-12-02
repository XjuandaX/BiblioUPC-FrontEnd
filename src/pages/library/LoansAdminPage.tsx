import { tabletCancelCategories, type TabletCancelCategory } from '@/config/reasonCategories'
import { loanStatusCode, requestStatusLabel } from '@/config/requestStatus'
import { SignatureView } from '@/components/domain/StaffSignature'
import { useState } from 'react'
import { useQueries } from '@tanstack/react-query'
import type { ReturnCondition, TabletLoan } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, DashboardCard } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Segmented } from '@/components/ui/Segmented'
import { ListToolbar } from '@/components/ui/ListToolbar'
import { Pagination } from '@/components/ui/Pagination'
import { DataTable } from '@/components/ui/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { FormField, Input, Select, Textarea } from '@/components/ui/FormField'
import { useAuth } from '@/context/AuthContext'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { useServerPage } from '@/hooks/useServerPage'
import { services } from '@/services'
import type { LoanPageQuery } from '@/services/contracts'
import { fmtDateTime, fmtShort, fmtTime } from '@/utils/dates'
import { cn } from '@/utils/misc'

type Tab = 'todos' | 'entregar' | 'prestadas' | 'vencidos' | 'historial'
/** Lo que cada pestaña le pide al servidor. «Vencidos e incidencias» son los préstamos con alguna novedad registrada. */
const TABS: { value: Tab; label: string; filter: Pick<LoanPageQuery, 'status' | 'hasIncident'> }[] = [
  { value: 'todos', label: 'Todos', filter: {} },
  { value: 'entregar', label: 'Por entregar', filter: { status: ['Reservada'] } },
  { value: 'prestadas', label: 'En préstamo', filter: { status: ['Entregada'] } },
  { value: 'vencidos', label: 'Vencidos e incidencias', filter: { hasIncident: true } },
  { value: 'historial', label: 'Historial', filter: { status: ['Devuelta', 'Cancelada'] } },
]
const filterOf = (tab: Tab) => TABS.find((t) => t.value === tab)!.filter
const REFRESH = 60000
type Dialog = { type: 'entrega' | 'devolucion' | 'detalle'; loan: TabletLoan } | null

const overdueText = (l: TabletLoan) => {
  const hours = Math.floor((Date.now() - new Date(`${l.date}T${l.end}`).getTime()) / 3600_000)
  return hours >= 24 ? `Vencido hace ${Math.floor(hours / 24)} día(s)` : `Vencido hace ${Math.max(hours, 0)} h`
}

/** HU-23 y HU-24: entrega y devolución de tablets, y consulta de préstamos vencidos e incidencias. */
const loanLabel = (l: TabletLoan) => l.statusLabel ?? requestStatusLabel(loanStatusCode[l.status], l.status, true)

export default function LoansAdminPage() {
  const { user } = useAuth()
  const by = user?.name ?? 'Responsable'
  const [tab, setTab] = useState<Tab>('entregar')
  const [text, setText] = useState('')
  const [selection, setDialog] = useState<Dialog>(null)
  const detailId = selection?.type === 'detalle' ? selection.loan.id : undefined
  const detail = useQuery({ queryKey: ['loans', 'detail', detailId], queryFn: () => services.tablets.getManagedLoan(detailId!), enabled: !!detailId })
  const dialog = selection?.type === 'detalle' && detail.data ? { ...selection, loan: detail.data } : selection

  // Entrega
  /** Código interno de la tablet que se entrega (del escáner de código de barras o escrito). */
  const [tabletCode, setTabletCode] = useState('')
  const [accessories, setAccessories] = useState<string[]>([])
  const [condition, setCondition] = useState('Buen estado')
  const [notes, setNotes] = useState('')
  // Devolución
  const [returnCondition, setReturnCondition] = useState<ReturnCondition>('Buen estado')
  const [returned, setReturned] = useState<string[]>([])

  // La tabla pagina, busca y filtra en el servidor; los contadores de cada pestaña piden solo el total (una fila).
  const pg = useServerPage('loans', (q) => services.tablets.listLoansPage({ ...q, ...filterOf(tab) }), text, { filter: tab, refetchInterval: REFRESH })
  const countOf = (filter: Pick<LoanPageQuery, 'status' | 'hasIncident'>, search?: string) => services.tablets.listLoansPage({ page: 1, pageSize: 1, search, ...filter }).then((p) => p.count)
  const tabCounts = useQueries({
    queries: TABS.map((t) => ({ queryKey: [...qk.loans(), 'count', t.value, pg.term], queryFn: () => countOf(t.filter, pg.term || undefined), refetchInterval: REFRESH })),
  })
  const count = (t: Tab) => tabCounts[TABS.findIndex((x) => x.value === t)].data
  const overdueQuery = useQuery({ queryKey: [...qk.loans(), 'count', 'overdue'], queryFn: () => countOf({ status: ['Vencida'] }), refetchInterval: REFRESH })
  const overdue = overdueQuery.data ?? 0
  const tablets = useQuery({ queryKey: qk.tablets, queryFn: () => services.tablets.list() })

  const done = { invalidate: ['loans', 'tablets', 'requests'], onSuccess: () => setDialog(null) }
  const deliver = useAction((l: TabletLoan) => services.tablets.registerDelivery(l.id, { tabletCode, accessories, condition, notes, by }), { ...done, success: 'Entrega registrada.' })
  const giveBack = useAction((l: TabletLoan) => services.tablets.registerReturn(l.id, { condition: returnCondition, accessories: returned, notes, by }), { ...done, success: 'Devolución registrada.' })
  const [toCancel, setToCancel] = useState<TabletLoan | null>(null)
  const cancel = useAction((v: { loan: TabletLoan; reason: string; category?: TabletCancelCategory }) => services.tablets.cancelLoanAsStaff(v.loan.id, v.reason, v.category), {
    invalidate: done.invalidate,
    success: 'Préstamo cancelado. Se avisó al usuario.',
    onSuccess: () => { setToCancel(null); setDialog(null) },
  })

  const freeTablets = tablets.data?.filter((t) => t.status === 'Disponible') ?? []
  const selectedTablet = tablets.data?.find((t) => t.code.toLowerCase() === tabletCode.trim().toLowerCase())

  const openDialog = (type: 'entrega' | 'devolucion' | 'detalle', loan: TabletLoan) => {
    if (type === 'detalle') return setDialog({ type, loan })
    setNotes('')
    if (type === 'entrega') {
      // La tablet concreta se elige al entregar: se escanea su código.
      setTabletCode('')
      setAccessories([])
      setCondition('Buen estado')
    } else {
      setReturnCondition('Buen estado')
      setReturned(loan.delivery?.accessories ?? [])
    }
    setDialog({ type, loan })
  }
  const pickTablet = (code: string) => {
    setTabletCode(code)
    setAccessories(tablets.data?.find((t) => t.code.toLowerCase() === code.trim().toLowerCase())?.accessories ?? [])
  }

  const actions = (l: TabletLoan) => (
    <div className="flex flex-wrap gap-1.5">
      {l.status === 'Reservada' && <Button icon="check" onClick={() => openDialog('entrega', l)}>Registrar entrega</Button>}
      {l.status === 'Reservada' && <Button variant="ghost" icon="x-circle" onClick={() => setToCancel(l)}>Cancelar</Button>}
      {(l.status === 'Entregada' || l.status === 'Vencida') && <Button variant={l.status === 'Vencida' ? 'danger' : 'primary'} icon="download" onClick={() => openDialog('devolucion', l)}>Registrar devolución</Button>}
    </div>
  )

  return (
    <>
      <ConfirmDialog
        open={!!toCancel}
        title="Cancelar préstamo"
        message={toCancel ? `${toCancel.userName} · ${fmtShort(toCancel.date)}, ${fmtTime(toCancel.start)}–${fmtTime(toCancel.end)}. Se avisará al usuario por correo.` : undefined}
        categories={tabletCancelCategories}
        reasonLabel="Motivo de la cancelación"
        confirmLabel="Cancelar préstamo"
        tone="danger"
        loading={cancel.isPending}
        onCancel={() => setToCancel(null)}
        onConfirm={(reason, category) => toCancel && cancel.mutate({ loan: toCancel, reason, category })}
      />
      <PageHeader title="Préstamos de tablets" description="Registra la entrega y la devolución de los equipos y consulta los préstamos vencidos y las novedades." />

      {overdue > 0 && (
        <button type="button" onClick={() => setTab('vencidos')} className="mb-5 flex w-full items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-left text-sm font-semibold text-red-800">
          <Icon name="alert-triangle" size={20} /> Hay {overdue} préstamo(s) vencido(s). Revísalos en “Vencidos e incidencias”.
        </button>
      )}

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <DashboardCard label="Por entregar" value={count('entregar') ?? '—'} icon="clock" tone="asesorias" />
        <DashboardCard label="En préstamo" value={count('prestadas') ?? '—'} icon="tablet" tone="capacitaciones" />
        <DashboardCard label="Vencidos" value={overdue} icon="alert-triangle" tone="tablets" />
        <DashboardCard label="Disponibles hoy" value={freeTablets.length} icon="check-circle" tone="brand" />
      </div>

      <Card padded={false} className="p-2 sm:p-4">
        <ListToolbar search={text} onSearch={setText} placeholder="Buscar por radicado, usuario o código de tablet…">
          <Segmented
            label="Vista"
            value={tab}
            onChange={setTab}
            className="justify-center"
            options={TABS.map((t) => ({ value: t.value, label: t.label, count: count(t.value) }))}
          />
        </ListToolbar>

        <QueryBoundary query={pg.query}>
          {() =>
            pg.rows.length === 0 ? (
              <EmptyState icon="tablet" title="Sin resultados" description={tab === 'vencidos' ? 'No hay préstamos vencidos ni novedades.' : 'No hay préstamos en esta vista.'} />
            ) : (<>
              <DataTable
                caption="Préstamos de tablets"
                rows={pg.rows}
                rowKey={(l) => l.id}
                onRowClick={(l) => openDialog('detalle', l)}
                columns={[
                  { header: 'Usuario', cell: (l) => <><p className="font-semibold">{l.userName}</p><p className="font-mono text-xs text-ink-soft">#{l.id}</p></> },
                  { header: 'Franja', cell: (l) => `${fmtShort(l.date)} · ${fmtTime(l.start)} – ${fmtTime(l.end)}` },
                  { header: 'Equipo', cell: (l) => l.tabletCode ?? <span className="text-ink-soft">Se asigna al entregarla</span> },
                  {
                    header: tab === 'vencidos' || tab === 'historial' ? 'Detalle' : 'Estado',
                    cell: (l) =>
                      tab === 'vencidos' ? (
                        <div className="space-y-1">
                          {l.status === 'Vencida' ? <p className="text-sm font-bold text-red-700">{overdueText(l)}</p> : <StatusBadge status={loanLabel(l)} />}
                          {l.incidents?.filter((i) => l.status !== 'Vencida' || i.type !== 'OVERDUE').map((i, n) => <p key={n} className="text-sm"><span className="font-semibold">{i.typeLabel}.</span> {i.description}</p>)}
                          {!l.incidents?.length && l.return?.condition === 'Con novedad' && <p className="text-sm"><StatusBadge status="Con novedad" tone="amber" /> {l.return.notes}</p>}
                        </div>
                      ) : tab === 'historial' ? (
                        <div className="space-y-1">
                          <StatusBadge status={loanLabel(l)} />
                          {l.return && <p className="text-xs text-ink-soft">Devuelta {fmtDateTime(l.return.at)} · {l.return.condition}</p>}
                        </div>
                      ) : (
                        <StatusBadge status={loanLabel(l)} />
                      ),
                  },
                ]}
              />
              <Pagination page={pg.page} pages={pg.pages} total={pg.total} onChange={pg.setPage} />
            </>)
          }
        </QueryBoundary>
      </Card>

      {/* Detalle del préstamo: desde aquí se gestionan las acciones */}
      <Modal
        open={dialog?.type === 'detalle'}
        size="lg"
        title={dialog ? `Préstamo #${dialog.loan.id}` : ''}
        description={dialog ? `${dialog.loan.userName} · ${fmtShort(dialog.loan.date)} · ${fmtTime(dialog.loan.start)} – ${fmtTime(dialog.loan.end)}` : undefined}
        onClose={() => setDialog(null)}
        footer={dialog ? <><Button variant="ghost" onClick={() => setDialog(null)}>Cerrar</Button>{actions(dialog.loan)}</> : undefined}
      >
        {dialog && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center gap-2"><StatusBadge status={loanLabel(dialog.loan)} />{dialog.loan.status === 'Vencida' && <span className="font-bold text-red-700">{overdueText(dialog.loan)}</span>}</div>
            <dl className="grid gap-3 sm:grid-cols-2">
              {[
                ['Usuario', dialog.loan.userName],
                ['Devolución hasta', `${fmtShort(dialog.loan.date)}, ${fmtTime(dialog.loan.end)}`],
                ['Solicitado', fmtDateTime(dialog.loan.createdAt)],
                ['Equipo', dialog.loan.tabletCode ?? 'Se asigna al entregarla'],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-tint p-3"><dt className="text-[11px] font-bold uppercase text-ink-soft">{k}</dt><dd className="font-semibold">{v}</dd></div>
              ))}
            </dl>
            {detail.isError && <p role="alert">No se pudo cargar la constancia del préstamo.</p>}
            {dialog.loan.delivery && (
              <div className="rounded-xl border border-line p-3">
                <p className="text-[11px] font-bold uppercase text-ink-soft">Entrega</p>
                {dialog.loan.delivery.signature && <SignatureView value={dialog.loan.delivery.signature} />}
                <p>{fmtDateTime(dialog.loan.delivery.at)} · {dialog.loan.delivery.by}</p>
                <p className="text-ink-soft">Accesorios: {dialog.loan.delivery.accessories.join(', ') || 'ninguno'} · Estado: {dialog.loan.delivery.condition}</p>
                {dialog.loan.delivery.notes && <p className="text-ink-soft">Obs.: {dialog.loan.delivery.notes}</p>}
              </div>
            )}
            {dialog.loan.return && (
              <div className={cn('rounded-xl border p-3', dialog.loan.return.condition === 'Con novedad' ? 'border-amber-300 bg-amber-50' : 'border-line')}>
                <p className="text-[11px] font-bold uppercase text-ink-soft">Devolución</p>
                {dialog.loan.return.signature && <SignatureView value={dialog.loan.return.signature} />}
                <p>{fmtDateTime(dialog.loan.return.at)} · {dialog.loan.return.by} · {dialog.loan.return.condition}</p>
                <p className="text-ink-soft">Accesorios devueltos: {dialog.loan.return.accessories.join(', ') || 'ninguno'}</p>
                {dialog.loan.return.notes && <p className="font-semibold">Novedad: {dialog.loan.return.notes}</p>}
              </div>
            )}
            {!dialog.loan.delivery && dialog.loan.status === 'Reservada' && <p className="text-ink-soft">Aún no se ha entregado. Usa “Registrar entrega” cuando el usuario retire el equipo.</p>}
          </div>
        )}
      </Modal>

      {/* Entrega */}
      <Modal
        open={dialog?.type === 'entrega'}
        title="Registrar entrega"
        description={dialog ? `${dialog.loan.userName} · #${dialog.loan.id} · devuelve antes de las ${fmtTime(dialog.loan.end)}` : undefined}
        onClose={() => setDialog(null)}
        footer={<><Button variant="ghost" onClick={() => setDialog(null)}>Volver</Button><Button icon="check" disabled={!tabletCode.trim()} loading={deliver.isPending} onClick={() => dialog && deliver.mutate(dialog.loan)}>Confirmar entrega</Button></>}
      >
        <div className="grid gap-4">
            {freeTablets.length === 0 && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">El inventario no muestra tablets disponibles en este momento. Si tienes una en la mano, escanea su código: el sistema confirma si se puede entregar.</p>}
            <FormField label="Código de la tablet que se entrega" required hint={selectedTablet ? `${selectedTablet.model} · ${selectedTablet.status}` : 'Escanea el código de barras o escríbelo (p. ej. TAB-01).'}>
              {(p) => (
                <>
                  <Input {...p} autoFocus list="free-tablets" value={tabletCode} onChange={(e) => pickTablet(e.target.value)} placeholder="TAB-01" autoComplete="off" />
                  <datalist id="free-tablets">{freeTablets.map((t) => <option key={t.id} value={t.code}>{t.model}</option>)}</datalist>
                </>
              )}
            </FormField>
            <fieldset>
              <legend className="mb-1.5 text-sm font-semibold">Accesorios entregados</legend>
              <div className="flex flex-wrap gap-4">
                {(selectedTablet?.accessories ?? []).map((a) => (
                  <label key={a} className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-brand-700" checked={accessories.includes(a)} onChange={(e) => setAccessories(e.target.checked ? [...accessories, a] : accessories.filter((x) => x !== a))} />{a}</label>
                ))}
              </div>
            </fieldset>
            <FormField label="Estado del equipo al entregar">
              {(p) => <Select {...p} value={condition} onChange={(e) => setCondition(e.target.value)}><option>Buen estado</option><option>Con detalles menores</option></Select>}
            </FormField>
            <FormField label="Observaciones (opcional)">{(p) => <Textarea {...p} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />}</FormField>
        </div>
      </Modal>

      {/* Devolución */}
      <Modal
        open={dialog?.type === 'devolucion'}
        title="Registrar devolución"
        description={dialog ? `${dialog.loan.userName} · ${dialog.loan.tabletCode} · #${dialog.loan.id}` : undefined}
        onClose={() => setDialog(null)}
        footer={<><Button variant="ghost" onClick={() => setDialog(null)}>Volver</Button><Button icon="check" disabled={returnCondition === 'Con novedad' && notes.trim().length < 5} loading={giveBack.isPending} onClick={() => dialog && giveBack.mutate(dialog.loan)}>Confirmar devolución</Button></>}
      >
        {dialog && (
          <div className="grid gap-4">
            {dialog.loan.status === 'Vencida' && <p className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-800">{overdueText(dialog.loan)}.</p>}
            <fieldset>
              <legend className="mb-1.5 text-sm font-semibold">Estado del equipo</legend>
              <div className="flex gap-3">
                {(['Buen estado', 'Con novedad'] as const).map((c) => (
                  <label key={c} className={cn('flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold', returnCondition === c ? 'border-brand-600 bg-brand-50' : 'border-line')}>
                    <input type="radio" name="cond" className="accent-brand-700" checked={returnCondition === c} onChange={() => setReturnCondition(c)} />{c}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-1.5 text-sm font-semibold">Accesorios devueltos</legend>
              <div className="flex flex-wrap gap-4">
                {(dialog.loan.delivery?.accessories ?? []).map((a) => (
                  <label key={a} className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-brand-700" checked={returned.includes(a)} onChange={(e) => setReturned(e.target.checked ? [...returned, a] : returned.filter((x) => x !== a))} />{a}</label>
                ))}
              </div>
              {(dialog.loan.delivery?.accessories ?? []).some((a) => !returned.includes(a)) && <p className="mt-1.5 text-xs font-semibold text-amber-800">Falta algún accesorio: descríbelo en las observaciones y marca “Con novedad”.</p>}
            </fieldset>
            <FormField label={returnCondition === 'Con novedad' ? 'Novedad detectada' : 'Observaciones (opcional)'} required={returnCondition === 'Con novedad'} hint={returnCondition === 'Con novedad' ? 'El equipo pasará a mantenimiento hasta que se revise.' : undefined}>
              {(p) => <Textarea {...p} rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />}
            </FormField>
          </div>
        )}
      </Modal>
    </>
  )
}
