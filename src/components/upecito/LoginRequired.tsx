import { useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { cn } from '@/utils/misc'
import upecitoLupa from '@/assets/upecito-lupa.webp'

/**
 * Lugar del formulario de un servicio cuando no hay sesión: Upecito, con su lupa, pide iniciar sesión o crear la
 * cuenta. `compact` apila la ilustración sobre el globo (columnas angostas, como la de Reservar espacio).
 */
export function LoginRequired({ action, compact, className }: { action: string; compact?: boolean; className?: string }) {
  const location = useLocation()
  const from = location.pathname + location.search
  return (
    <div className={cn('rounded-2xl bg-tint p-5 sm:p-6', compact ? 'text-center' : 'grid items-center gap-4 sm:grid-cols-[auto_1fr]', className)}>
      <img src={upecitoLupa} alt="" aria-hidden draggable={false} className={cn('select-none', compact ? 'mx-auto w-32' : 'mx-auto w-36 sm:w-44')} />
      <div
        className={cn(
          'relative rounded-2xl border border-line/70 bg-white p-5 shadow-sm',
          // Colita del globo hacia Upecito: arriba en la versión apilada, a la izquierda en la de dos columnas.
          'before:absolute before:size-4 before:rotate-45 before:border-line/70 before:bg-white',
          compact
            ? 'mt-4 before:-top-2 before:left-1/2 before:-translate-x-1/2 before:border-l before:border-t'
            : 'max-sm:mt-2 max-sm:before:-top-2 max-sm:before:left-1/2 max-sm:before:-translate-x-1/2 max-sm:before:border-l max-sm:before:border-t sm:before:-left-2 sm:before:top-1/2 sm:before:-translate-y-1/2 sm:before:border-b sm:before:border-l',
        )}
      >
        <p className="text-lg font-extrabold leading-snug">¡Alto ahí! Primero necesito saber quién eres</p>
        <p className="mt-1 text-sm text-ink-soft">
          Para {action} inicia sesión con tu correo institucional. Si aún no tienes cuenta, créala en un momento.
        </p>
        <div className={cn('mt-4 flex flex-wrap gap-2', compact && 'justify-center')}>
          <Button to="/login" state={{ from }} icon="user">Iniciar sesión</Button>
          <Button to="/registro" state={{ from }} variant="outline" icon="user-plus">Crear cuenta</Button>
        </div>
      </div>
    </div>
  )
}
