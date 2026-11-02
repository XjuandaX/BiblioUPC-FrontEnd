import type { RequestHistoryEntry } from '@/types'
import { fmtDateTime } from '@/utils/dates'

/** Historial de estados de una solicitud, del más antiguo al más reciente (HU-08, CA2). */
export function RequestTimeline({ history }: { history: RequestHistoryEntry[] }) {
  return (
    <ol className="relative space-y-4 border-l-2 border-line pl-5" aria-label="Historial de la solicitud">
      {history.map((h, i) => (
        <li key={`${h.at}-${i}`} className="relative">
          <span className="absolute -left-[27px] top-1 size-3 rounded-full border-2 border-white bg-brand-600" aria-hidden="true" />
          <p className="text-sm font-bold">{h.status}</p>
          <p className="text-xs text-ink-soft">
            {fmtDateTime(h.at)}
            {h.by && ` · ${h.by}`}
          </p>
          {h.reason && <p className="mt-1 text-sm text-ink-soft">{h.reason}</p>}
        </li>
      ))}
    </ol>
  )
}
