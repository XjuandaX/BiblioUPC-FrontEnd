import { Link } from 'react-router-dom'
import { cn } from '@/utils/misc'

/** Logo oficial de la Universidad (design/assets/LOGO_UNICESAR_2024.png → public/logo-upc.png). */
export function LogoMark({ className }: { className?: string }) {
  return <img src="/logo-upc.png" alt="Logo Universidad Popular del Cesar" className={cn('size-10 object-contain', className)} />
}

export function Logo({ compact }: { compact?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-3" aria-label="CRAI UPC, ir al inicio">
      <LogoMark />
      <span className="leading-tight">
        <span className="block text-lg font-extrabold text-brand-700">
          CRAI <span className="font-normal text-slate-300">|</span> <span className="text-xs font-bold tracking-wider">BIBLIOTECA</span>
        </span>
        {!compact && <span className="block text-[11px] font-medium uppercase text-ink-soft">Universidad Popular del Cesar</span>}
      </span>
    </Link>
  )
}
