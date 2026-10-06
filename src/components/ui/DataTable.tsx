import type { ReactNode } from 'react'
import { cn } from '@/utils/misc'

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

      <ul className="space-y-3 md:hidden">
        {rows.map((row) => {
          const key = rowKey(row)
          return (
            <li
              key={key}
              onClick={onRowClick && (() => onRowClick(row))}
              className={cn('space-y-2 rounded-xl border border-line bg-white p-4', selectedKey === key && 'border-brand-600 bg-brand-50')}
            >
              {columns.map((c) => (
                <div key={c.header} className={cn('flex items-start justify-between gap-3 text-sm', c.hideLabelOnMobile && 'block')}>
                  {!c.hideLabelOnMobile && <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-ink-soft">{c.header}</span>}
                  <div className={cn(!c.hideLabelOnMobile && 'text-right')}>{c.cell(row)}</div>
                </div>
              ))}
            </li>
          )
        })}
      </ul>
    </>
  )
}
