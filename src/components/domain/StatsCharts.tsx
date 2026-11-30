import { useState, type ReactNode } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { StatsPoint } from '@/types'
import { Card, CardHeading } from '@/components/ui/Card'
import { monthLabel } from '@/utils/stats'
import { cn } from '@/utils/misc'

/**
 * Colores de los servicios (los mismos tonos del portal). El orden es fijo y está validado para daltonismo
 * con el validador de paletas: Capacitaciones → Espacios → Asesorías → Tablets. Nunca se asignan por posición.
 */
export const SERVICES = [
  { label: 'Capacitación', title: 'Capacitaciones', color: '#a43ac1', icon: 'graduation-cap', tone: 'capacitaciones' },
  { label: 'Reserva de espacio', title: 'Reservas de espacios', color: '#337f33', icon: 'door-open', tone: 'espacios' },
  { label: 'Asesoría', title: 'Asesorías', color: '#2477a4', icon: 'headset', tone: 'asesorias' },
  { label: 'Préstamo de tablet', title: 'Préstamos de tablets', color: '#d4212c', icon: 'tablet', tone: 'tablets' },
] as const
export type ServiceLabel = (typeof SERVICES)[number]['label']

const INK = '#131b2e'
const MUTED = '#5b6375'
const GRID = '#e1e7e1'
const BRAND = '#107b42'
const pct = (v: number, total: number) => (total ? `${((v / total) * 100).toFixed(v / total < 0.1 ? 1 : 0)} %` : '0 %')

const tooltipStyle = { borderRadius: 12, border: `1px solid ${GRID}`, fontSize: 12, boxShadow: '0 4px 16px rgba(19,27,46,0.08)' }

/** Dona de participación por servicio, con leyenda que nombra cada porción y su valor (la identidad no depende solo del color). */
export function ServiceDonut({ data, total, action, compact = false }: { data: StatsPoint[]; total: number; action?: ReactNode; compact?: boolean }) {
  const rows = SERVICES.map((s) => ({ ...s, value: data.find((p) => p.label === s.label)?.value ?? 0 })).filter((s) => s.value > 0)
  const top = [...rows].sort((a, b) => b.value - a.value)[0]
  return (
    <Card className="h-full">
      <CardHeading action={action} icon="pie-chart" title="Participación por servicio" subtitle={top ? `${top.title} concentra el ${pct(top.value, total)} de los usos` : 'Sin usos en el periodo'} />
      <div className={cn('grid items-center gap-4', !compact && 'sm:grid-cols-[minmax(0,13rem)_1fr]')}>
        <div className={cn('relative mx-auto w-full', compact ? 'h-36 max-w-36' : 'h-52 max-w-[13rem]')} role="img" aria-label={`Dona: usos por servicio. ${rows.map((r) => `${r.title}: ${r.value}`).join(', ')}`}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie isAnimationActive={false} data={rows} dataKey="value" nameKey="title" innerRadius="64%" outerRadius="96%" paddingAngle={1.5} stroke="#fff" strokeWidth={2} startAngle={90} endAngle={-270}>
                {rows.map((r) => <Cell key={r.label} fill={r.color} />)}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} formatter={(v, name) => [`${v} usos (${pct(Number(v), total)})`, name]} />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
            <div><p className="text-2xl font-extrabold leading-none">{total.toLocaleString('es-CO')}</p><p className="mt-1 text-[11px] font-semibold text-ink-soft">usos</p></div>
          </div>
        </div>
        <ul className="space-y-2.5">
          {SERVICES.map((s) => {
            const v = data.find((p) => p.label === s.label)?.value ?? 0
            return (
              <li key={s.label} className="flex items-center gap-3 text-sm">
                <span className="size-3 shrink-0 rounded-sm" style={{ background: s.color }} aria-hidden />
                <span className="flex-1 font-semibold">{s.title}</span>
                <span className="font-bold tabular-nums">{v.toLocaleString('es-CO')}</span>
                <span className="w-14 text-right text-xs tabular-nums text-ink-soft">{pct(v, total)}</span>
              </li>
            )
          })}
        </ul>
      </div>
    </Card>
  )
}

/** Usos por mes apilados por servicio (las porciones suman el total del mes). */
export function StackedMonthly({ byService }: { byService: Partial<Record<ServiceLabel, StatsPoint[]>> }) {
  const months = [...new Set(Object.values(byService).flatMap((s) => s?.map((p) => p.label) ?? []))].sort()
  const data = months.map((m) => ({ label: monthLabel(m), ...Object.fromEntries(SERVICES.map((s) => [s.label, byService[s.label]?.find((p) => p.label === m)?.value ?? 0])) }))
  if (!data.length) return <p className="grid h-72 place-items-center text-sm text-ink-soft">Sin usos en el periodo.</p>
  return (
    <div className="h-72" role="img" aria-label={`Barras apiladas: usos por mes y servicio. ${data.map((d) => d.label).join(', ')}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }} barCategoryGap="28%">
          <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 12, fill: MUTED }} tickLine={false} axisLine={{ stroke: GRID }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: MUTED }} tickLine={false} axisLine={false} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(16,123,66,0.06)' }} formatter={(v, name) => [v, SERVICES.find((s) => s.label === name)?.title ?? name]} />
          <Legend iconType="square" iconSize={10} formatter={(v: string) => <span style={{ color: INK, fontSize: 12, fontWeight: 600 }}>{SERVICES.find((s) => s.label === v)?.title ?? v}</span>} />
          {SERVICES.map((s, i) => (
            <Bar key={s.label} isAnimationActive={false} dataKey={s.label} stackId="usos" fill={s.color} stroke="#fff" strokeWidth={1} maxBarSize={44} radius={i === SERVICES.length - 1 ? [4, 4, 0, 0] : 0} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

/**
 * Mapa de calor facultad × servicio: un solo tono (verde UPC) de claro a oscuro según los usos.
 * Cada celda dice su número, así que el color solo refuerza.
 */
export function FacultyHeatmap({ rows }: { rows: { faculty: string; values: Partial<Record<ServiceLabel, number>>; total: number }[] }) {
  const [hover, setHover] = useState<string>()
  const max = Math.max(1, ...rows.flatMap((r) => SERVICES.map((s) => r.values[s.label] ?? 0)))
  const grand = rows.reduce((a, r) => a + r.total, 0)
  if (!rows.length) return <p className="py-8 text-center text-sm text-ink-soft">Sin datos de programa en el periodo.</p>
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[40rem] border-separate border-spacing-1 text-sm">
        <caption className="sr-only">Usos por facultad y servicio</caption>
        <thead>
          <tr>
            <th scope="col" className="px-2 text-left text-xs font-bold uppercase text-ink-soft">Facultad</th>
            {SERVICES.map((s) => (
              <th key={s.label} scope="col" className="px-2 text-center text-xs font-bold text-ink-soft">
                <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: s.color }} aria-hidden />{s.title}</span>
              </th>
            ))}
            <th scope="col" className="px-2 text-right text-xs font-bold uppercase text-ink-soft">Total</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.faculty}>
              <th scope="row" className="max-w-[16rem] truncate px-2 py-1 text-left font-semibold" title={r.faculty}>{r.faculty.replace(/^Facultad de /, '')}</th>
              {SERVICES.map((s) => {
                const v = r.values[s.label] ?? 0
                const t = v / max
                const key = `${r.faculty}|${s.label}`
                return (
                  <td
                    key={s.label}
                    onMouseEnter={() => setHover(key)}
                    onMouseLeave={() => setHover(undefined)}
                    title={`${r.faculty} · ${s.title}: ${v} usos (${pct(v, r.total)} de la facultad)`}
                    className={cn('h-10 rounded-lg text-center font-bold tabular-nums transition-shadow', hover === key && 'ring-2 ring-ink/70')}
                    style={{ background: v ? `color-mix(in oklab, ${BRAND} ${Math.round(12 + t * 80)}%, #f3f7f3)` : '#f5f8f5', color: t > 0.5 ? '#fff' : v ? INK : '#9aa39a' }}
                  >
                    {v || '—'}
                  </td>
                )
              })}
              <td className="px-2 text-right font-extrabold tabular-nums">{r.total}<span className="ml-1.5 text-xs font-semibold text-ink-soft">{pct(r.total, grand)}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-2 flex items-center justify-end gap-2 px-2 text-[11px] font-semibold text-ink-soft">
        Menos usos
        <span className="h-2.5 w-28 rounded-full" style={{ background: `linear-gradient(90deg, color-mix(in oklab, ${BRAND} 12%, #f3f7f3), ${BRAND})` }} aria-hidden />
        Más usos
      </div>
    </div>
  )
}

/** Barras horizontales de una sola serie (un solo tono; el título nombra la serie), con el valor al final de cada barra. */
export function SeriesCard({ title, subtitle, data, className, total }: { title: string; subtitle?: string; data: StatsPoint[]; className?: string; total?: number }) {
  const height = Math.max(140, data.length * 40 + 30)
  return (
    <Card className={className}>
      <CardHeading title={title} subtitle={subtitle} />
      {!data.length ? <p className="py-8 text-center text-sm text-ink-soft">Sin datos.</p> : (
        <div style={{ height }} role="img" aria-label={`Gráfico de barras ${title.toLowerCase()}: ${data.map((d) => `${d.label}: ${d.value}`).join(', ')}`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 0, right: 48, left: 8, bottom: 0 }} barCategoryGap={8}>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID} horizontal={false} />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: MUTED }} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="label" width={150} tick={{ fontSize: 12, fill: INK }} tickLine={false} axisLine={{ stroke: GRID }} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => [total ? `${v} (${pct(Number(v), total)})` : v, 'Usos']} cursor={{ fill: 'rgba(16,123,66,0.06)' }} />
              <Bar isAnimationActive={false} dataKey="value" name="Usos" fill={BRAND} radius={[0, 4, 4, 0]} maxBarSize={24} label={{ position: 'right', fontSize: 12, fill: MUTED, fontWeight: 600 }} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  )
}

/** Dona pequeña para partes de un todo con pocas categorías (tipo de usuario, modalidad), con leyenda y porcentaje. */
export function SmallDonut({ title, subtitle, data, colors }: { title: string; subtitle?: string; data: StatsPoint[]; colors: string[] }) {
  const total = data.reduce((a, p) => a + p.value, 0)
  return (
    <Card className="h-full">
      <CardHeading title={title} subtitle={subtitle} />
      {!total ? <p className="py-8 text-center text-sm text-ink-soft">Sin datos.</p> : (
        <div className="flex flex-wrap items-center gap-4">
          <div className="h-36 w-36 shrink-0" role="img" aria-label={`Dona ${title.toLowerCase()}: ${data.map((d) => `${d.label}: ${d.value}`).join(', ')}`}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie isAnimationActive={false} data={data} dataKey="value" nameKey="label" innerRadius="60%" outerRadius="96%" paddingAngle={1.5} stroke="#fff" strokeWidth={2} startAngle={90} endAngle={-270}>
                  {data.map((d, i) => <Cell key={d.label} fill={colors[i] ?? '#a7b0a7'} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} formatter={(v, name) => [`${v} (${pct(Number(v), total)})`, name]} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="min-w-[9rem] flex-1 space-y-2 text-sm">
            {data.map((d, i) => (
              <li key={d.label} className="flex items-center gap-2">
                <span className="size-3 shrink-0 rounded-sm" style={{ background: colors[i] ?? '#a7b0a7' }} aria-hidden />
                <span className="flex-1 font-semibold">{d.label}</span>
                <span className="text-xs font-bold tabular-nums text-ink-soft">{pct(d.value, total)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  )
}
