import { useMemo, useState } from 'react'
import type { StatsPoint, StatsReport } from '@/types'
import { Button } from '@/components/ui/Button'
import { SERVICES } from '@/components/domain/StatsCharts'
import { monthLabel } from '@/utils/stats'
import { Upecito, type UpecitoExpression } from './Upecito'

type Fact = { text: string; expression: UpecitoExpression }

const informed = (series: StatsPoint[]) => series.filter((p) => p.value > 0 && !/no informad/i.test(p.label))
const top = (series: StatsPoint[]) => [...informed(series)].sort((a, b) => b.value - a.value)[0]

/** Datos curiosos calculados a partir del mismo reporte que muestra la página. */
function factsOf(r: StatsReport, showServices: boolean): Fact[] {
  const pct = (v: number) => `${Math.round((v / r.total) * 100)} %`
  const facts: Fact[] = []

  const peak = top(r.byMonth)
  if (peak && r.byMonth.length > 1) facts.push({ expression: 'sorpresa', text: `${monthLabel(peak.label)} fue el mes con más movimiento: ${peak.value.toLocaleString('es-CO')} usos en un solo mes.` })

  const service = showServices ? top(r.byService) : undefined
  if (service) {
    const title = SERVICES.find((s) => s.label === service.label)?.title ?? service.label
    facts.push({ expression: 'feliz', text: `${title} es el servicio favorito: se lleva el ${pct(service.value)} de todos los usos del periodo.` })
  }

  const program = top(r.byProgram)
  if (program) facts.push({ expression: 'pensando', text: `El programa que más usa BiblioUPC es ${program.label}, con ${program.value.toLocaleString('es-CO')} usos.` })

  const students = r.byUserType.filter((p) => /estudiante/i.test(p.label)).reduce((a, p) => a + p.value, 0)
  const studentsOf10 = Math.round((students / r.total) * 10)
  if (studentsOf10 > 0) facts.push({ expression: 'guino', text: `De cada 10 usos, ${studentsOf10} son de estudiantes.` })

  const modality = top(r.byModality)
  const withModality = informed(r.byModality).reduce((a, p) => a + p.value, 0)
  if (modality && withModality) facts.push({ expression: 'pensando', text: `En capacitaciones y asesorías gana la modalidad ${modality.label.toLowerCase()}: ${Math.round((modality.value / withModality) * 100)} % de las que la informan.` })

  const finished = r.byStatus.filter((p) => /finalizad/i.test(p.label)).reduce((a, p) => a + p.value, 0)
  if (finished) facts.push({ expression: 'feliz', text: `${finished.toLocaleString('es-CO')} solicitudes llegaron hasta «Finalizada». ¡Eso es el ${pct(finished)} del total!` })

  return facts
}

/** Tarjeta de Estadísticas donde Upecito cuenta datos curiosos del uso de los servicios. */
export function UpecitoFacts({ report, showServices }: { report: StatsReport; showServices: boolean }) {
  const facts = useMemo(() => factsOf(report, showServices), [report, showServices])
  const [i, setI] = useState(0)
  if (!facts.length) return null
  const fact = facts[i % facts.length]

  return (
    <div className="flex items-end gap-2 rounded-2xl border border-line/70 bg-white px-4 pt-3 sm:gap-4">
      <Upecito key={i} expression={fact.expression} className="mb-2 w-20 shrink-0 motion-safe:animate-upecito sm:w-28" />
      <div className="mb-4 min-w-0 flex-1 rounded-2xl rounded-bl-md bg-brand-50 p-4">
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-brand-700">Upecito · ¿Sabías que…?</p>
        <p className="mt-1 text-sm text-ink" aria-live="polite">{fact.text}</p>
        {facts.length > 1 && (
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-xs tabular-nums text-ink-soft">{(i % facts.length) + 1} de {facts.length}</span>
            <Button size="sm" variant="soft" icon="sparkles" onClick={() => setI(i + 1)}>Otro dato</Button>
          </div>
        )}
      </div>
    </div>
  )
}
