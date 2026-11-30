import { useMemo, useState } from 'react'
import type { IncidentTypeCode, TabletIncident } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, DashboardCard } from '@/components/ui/Card'
import { DataTable } from '@/components/ui/DataTable'
import { ListToolbar, FilterSelect } from '@/components/ui/ListToolbar'
import { Pagination, usePagination } from '@/components/ui/Pagination'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { qk, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { fmtDateTime } from '@/utils/dates'

/** Tipos de novedad del backend (`IncidentType`), con el tono de su etiqueta. */
const TYPES: { code: IncidentTypeCode; label: string; tone: 'red' | 'amber' | 'gray' | 'blue' }[] = [
  { code: 'OVERDUE', label: 'Préstamo vencido', tone: 'red' },
  { code: 'LATE_RETURN', label: 'Devolución tardía', tone: 'amber' },
  { code: 'DAMAGE', label: 'Daño', tone: 'red' },
  { code: 'MISSING_ACCESSORY', label: 'Accesorio faltante', tone: 'amber' },
  { code: 'LOSS', label: 'Pérdida', tone: 'red' },
  { code: 'OTHER', label: 'Otra', tone: 'gray' },
]
const toneOf = (code: IncidentTypeCode) => TYPES.find((t) => t.code === code)?.tone ?? 'gray'

/**
 * HU-24: novedades de los préstamos de tablets (`GET /tablets/incidents/`). Solo muestra lo que el backend
 * registra en cada novedad: tipo, préstamo, tablet, usuario, descripción, quién la reportó y cuándo.
 */
export default function TabletIncidentsPage() {
  const [type, setType] = useState<IncidentTypeCode | 'todos'>('todos')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [text, setText] = useState('')

  // Tipo y fechas se filtran en el backend; la búsqueda por texto, aquí.
  const filter = { type: type === 'todos' ? undefined : type, from: from || undefined, to: to || undefined }
  const query = useQuery({ queryKey: [...qk.loans(), 'incidents', filter], queryFn: () => services.tablets.listIncidents(filter) })
  const all = query.data ?? []
  const rows = useMemo(() => {
    const q = text.trim().toLowerCase()
    return all.filter((i) => !q || `${i.loanId} ${i.requesterName} ${i.tabletCode ?? ''} ${i.description} ${i.reportedBy ?? ''}`.toLowerCase().includes(q))
  }, [all, text])
  const pg = usePagination(rows, `${text}|${type}|${from}|${to}`)
  const count = (codes: IncidentTypeCode[]) => all.filter((i) => codes.includes(i.type)).length

  return (
    <>
      <PageHeader title="Novedades de préstamos" description="Daños, accesorios faltantes, pérdidas y préstamos vencidos registrados en los préstamos de tablets. Las de vencimiento las registra el sistema automáticamente." />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <DashboardCard label="Novedades" value={all.length} icon="clipboard-list" tone="brand" hint="Con los filtros de tipo y fecha" />
        <DashboardCard label="Vencidos o tardíos" value={count(['OVERDUE', 'LATE_RETURN'])} icon="clock" tone="tablets" />
        <DashboardCard label="Daños o pérdidas" value={count(['DAMAGE', 'LOSS'])} icon="alert-triangle" tone="capacitaciones" />
        <DashboardCard label="Accesorios faltantes" value={count(['MISSING_ACCESSORY'])} icon="tablet" tone="asesorias" />
      </div>

      <Card padded={false} className="p-2 sm:p-4">
        <ListToolbar search={text} onSearch={setText} placeholder="Buscar por préstamo, usuario, tablet o descripción…">
          <FilterSelect label="Tipo de novedad" value={type} onChange={(v) => setType(v as IncidentTypeCode | 'todos')} options={[{ value: 'todos', label: 'Tipo: todos' }, ...TYPES.map((t) => ({ value: t.code, label: t.label }))]} />
          <label className="flex items-center gap-2 text-sm font-semibold text-ink-soft">Desde
            <input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className="h-9 rounded-lg border border-line-strong bg-white px-2 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20" />
          </label>
          <label className="flex items-center gap-2 text-sm font-semibold text-ink-soft">Hasta
            <input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className="h-9 rounded-lg border border-line-strong bg-white px-2 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20" />
          </label>
        </ListToolbar>

        <QueryBoundary query={query}>
          {() =>
            rows.length === 0 ? (
              <EmptyState icon="check-circle" title="Sin novedades" description={text || type !== 'todos' || from || to ? 'No hay novedades con esos filtros o búsqueda.' : 'Ningún préstamo tiene novedades registradas.'} />
            ) : (
              <>
                <DataTable
                  caption="Novedades de préstamos de tablets"
                  rows={pg.slice}
                  rowKey={(i: TabletIncident) => i.id}
                  columns={[
                    { header: 'Fecha', cell: (i) => <span className="whitespace-nowrap">{fmtDateTime(i.createdAt)}</span> },
                    { header: 'Tipo', cell: (i) => <StatusBadge status={i.typeLabel} tone={toneOf(i.type)} /> },
                    { header: 'Préstamo', cell: (i) => <><p className="font-semibold">{i.requesterName}</p><p className="font-mono text-xs text-ink-soft">#{i.loanId}{i.tabletCode ? ` · ${i.tabletCode}` : ''}</p></> },
                    { header: 'Descripción', cell: (i) => <span className="text-sm">{i.description || <span className="text-ink-soft">Sin descripción</span>}</span> },
                    { header: 'Reportó', cell: (i) => i.reportedBy || <span className="text-ink-soft">Sistema</span> },
                  ]}
                />
                <Pagination page={pg.page} pages={pg.pages} total={pg.total} onChange={pg.setPage} />
              </>
            )
          }
        </QueryBoundary>
      </Card>
    </>
  )
}
