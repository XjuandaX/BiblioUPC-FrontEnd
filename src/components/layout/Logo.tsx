import { Link } from 'react-router-dom'
import { cn } from '@/utils/misc'

/** Logo institucional (cubo). Archivo oficial de la Universidad, sin modificar. */
export function LogoMark({ className }: { className?: string }) {
  return <img src="/logo-upc.png" alt="Universidad Popular del Cesar" className={cn('size-10 object-contain', className)} />
}

/** Logo institucional horizontal. Archivo oficial de la Universidad, sin modificar. */
export function LogoFull({ className }: { className?: string }) {
  return <img src="/logo-upc-horizontal.png" alt="Universidad Popular del Cesar" className={cn('h-10 w-auto', className)} />
}

/** Logo de la Universidad + nombre del servicio como texto aparte. */
export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-3" aria-label="Biblioteca, ir al inicio">
      <LogoFull />
      <span className="border-l border-line pl-3 text-lg font-extrabold text-brand-700">Biblioteca</span>
    </Link>
  )
}
