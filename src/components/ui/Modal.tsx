import { useEffect, useRef, type ReactNode } from 'react'
import { cn } from '@/utils/misc'
import { Icon } from './Icon'

interface ModalProps {
  open: boolean
  title: string
  description?: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  size?: 'md' | 'lg'
}

/** Diálogo modal basado en <dialog>: foco, tecla Esc y fondo inerte los gestiona el navegador. */
export function Modal({ open, title, description, onClose, children, footer, size = 'md' }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)
  // `close()` dispara el evento `close` un instante después. Si este diálogo se cerró porque la página abrió otro
  // (del detalle a "Registrar entrega"), ese evento tardío no debe llamar a `onClose` y cerrar también el nuevo.
  const isOpen = useRef(open)
  isOpen.current = open

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={() => isOpen.current && onClose()}
      onClick={(e) => e.target === ref.current && onClose()}
      className={cn(
        'm-auto w-[calc(100%-2rem)] rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-ink/50 backdrop:backdrop-blur-[2px]',
        size === 'md' ? 'max-w-lg' : 'max-w-2xl',
      )}
    >
      {open && (
        <div className="flex max-h-[calc(100dvh-2rem)] flex-col sm:max-h-[85vh]">
          <header className="flex items-start justify-between gap-4 border-b border-line px-4 py-3.5 sm:px-6 sm:py-4">
            <div className="min-w-0">
              <h2 className="break-words text-lg font-bold">{title}</h2>
              {description && <p className="mt-0.5 text-sm text-ink-soft">{description}</p>}
            </div>
            <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-lg p-1.5 text-ink-soft hover:bg-tint">
              <Icon name="x" />
            </button>
          </header>
          <div className="overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">{children}</div>
          {/* En móvil los botones del pie se reparten el ancho (dos por fila) para no ocupar media pantalla. */}
          {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-line bg-canvas px-4 py-3 sm:px-6 sm:py-4 max-sm:[&>*]:flex-1 max-sm:[&>*]:basis-[calc(50%-0.25rem)]">{footer}</footer>}
        </div>
      )}
    </dialog>
  )
}
