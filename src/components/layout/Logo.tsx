import { Link } from 'react-router-dom'
import { cn } from '@/utils/misc'

/** Logo institucional (cubo). Archivo oficial de la Universidad, sin modificar respetando manual pág. 11. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <img
      src="/logo-upc.png"
      alt="Universidad Popular del Cesar"
      className={cn('size-10 object-contain transition-transform duration-200 hover:scale-105', className)}
    />
  )
}

/** Logo institucional horizontal oficial (símbolo UPC + logotipo). Archivo oficial sin distorsión. */
export function LogoFull({ className }: { className?: string }) {
  return (
    <img
      src="/logo-upc-horizontal.png"
      alt="Universidad Popular del Cesar"
      className={cn('h-10 w-auto object-contain transition-transform duration-200', className)}
    />
  )
}

/**
 * Logosímbolo horizontal oficial aplicado a dependencias académicas y administrativas
 * según el Manual de Identidad UPC (Pág. 12):
 * Logosímbolo horizontal a la izquierda + línea divisoria vertical + nombre de la dependencia a la derecha.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <Link
      to="/"
      className={cn(
        'group flex items-center gap-3.5 transition-all duration-200 hover:opacity-95',
        className
      )}
      aria-label="BiblioUPC, ir al inicio"
    >
      <LogoFull className="h-9 sm:h-10 w-auto group-hover:scale-[1.02] transition-transform duration-200" />
      <div className="flex flex-col border-l-2 border-brand-500 pl-3 leading-tight select-none">
        <span className="font-heading text-lg sm:text-xl font-extrabold tracking-tight text-brand-700 group-hover:text-brand-800 transition-colors">
          Biblio<span className="text-brand-500">UPC</span>
        </span>
        <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-ink-soft">
          División de Biblioteca
        </span>
      </div>
    </Link>
  )
}
