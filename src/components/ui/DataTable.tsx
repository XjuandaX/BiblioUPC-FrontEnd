import type { ReactNode } from 'react'
import { cn } from '@/utils/misc'
import { Icon } from './Icon'

export interface Column<T> {
  header: string
  cell: (row: T) => ReactNode
  className?: string
  /** En móvil la celda se muestra sin etiqueta (útil para título y acciones). */
  hideLabelOnMobile?: boolean
}

interface Props<T> {
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string
  onRowClick?: (row: T) => void
  selectedKey?: string
  caption?: string
}

/** Tabla en escritorio; en móvil cada fila se convierte en una tarjeta con etiqueta + valor. */
export function DataTable<T>({ columns, rows, rowKey, onRowClick, selectedKey, caption }: Props<T>) {
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr className="border-b border-line text-xs uppercase tracking-wide text-ink-soft">
              {columns.map((c) => (
                <th key={c.header} scope="col" className={cn('px-4 py-3 font-semibold', c.className)}>{c.header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const key = rowKey(row)
              return (
                <tr
                  key={key}
                  onClick={onRowClick && (() => onRowClick(row))}
                  className={cn('border-b border-line/70 last:border-0', onRowClick && 'cursor-pointer hover:bg-tint/60', selectedKey === key && 'bg-brand-50')}
                >
                  {columns.map((c) => (
                    <td key={c.header} className={cn('px-4 py-3 align-middle', c.className)}>{c.cell(row)}</td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/*
        Móvil y tablet vertical: cada fila es una tarjeta. La primera columna (quién o qué) hace de título a todo el
        ancho; las demás van en pares etiqueta / valor alineados; las columnas sin etiqueta (acciones) van al pie.
      */}
      <ul className="space-y-3 md:hidden">
        {rows.map((row) => {
          const key = rowKey(row)
          const [title, ...rest] = columns
          const fields = rest.filter((c) => !c.hideLabelOnMobile)
          const footer = rest.filter((c) => c.hideLabelOnMobile)
          return (
            <li
              key={key}
              onClick={onRowClick && (() => onRowClick(row))}
              // Tarjeta que abre el detalle: se puede enfocar y abrir con Enter, y un chevron indica que se toca.
              tabIndex={onRowClick ? 0 : undefined}
              onKeyDown={onRowClick && ((e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onRowClick(row) } })}
              className={cn('min-w-0 rounded-xl border border-line bg-white text-sm', onRowClick && 'cursor-pointer active:bg-tint/60', selectedKey === key && 'border-brand-600 bg-brand-50')}
            >
              {title && (
                <div className="flex items-start gap-2 px-4 pb-2 pt-3.5">
                  <div className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]">{title.cell(row)}</div>
                  {onRowClick && <Icon name="chevron-right" size={18} className="mt-0.5 shrink-0 text-ink-soft" />}
                </div>
              )}
              {fields.length > 0 && (
                <dl className="grid grid-cols-[minmax(5.5rem,auto)_minmax(0,1fr)] gap-x-3 gap-y-2 px-4 pb-3.5 pt-1">
                  {fields.map((c) => (
                    <div key={c.header} className="contents">
                      <dt className="pt-0.5 text-[11px] font-semibold uppercase tracking-wide text-ink-soft">{c.header}</dt>
                      <dd className="min-w-0 break-words [overflow-wrap:anywhere]">{c.cell(row)}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {footer.map((c) => (
                // El pie no propaga el clic: sus botones tienen su propia acción.
                <div key={c.header} onClick={(e) => e.stopPropagation()} className="border-t border-line/70 bg-canvas/60 px-4 py-2.5 last:rounded-b-xl">
                  {c.cell(row)}
                </div>
              ))}
            </li>
          )
        })}
      </ul>
    </>
  )
}
