import { cn } from '@/utils/misc'
import upecitoSaludo from '@/assets/upecito-saludo.webp'
import upecitoLectura from '@/assets/upecito-lectura.webp'

export type UpecitoExpression = 'feliz' | 'guino' | 'sorpresa' | 'pensando'
export type UpecitoPose = 'abajo' | 'saludo' | 'senala'

/** Mapa de expresión a imagen: feliz y guiño usan la pose de saludo; pensando y sorpresa la de lectura. */
const IMAGE_BY_EXPRESSION: Record<UpecitoExpression, string> = {
  feliz: upecitoSaludo,
  guino: upecitoSaludo,
  sorpresa: upecitoLectura,
  pensando: upecitoLectura,
}

/**
 * Upecito, la mascota de la UPC, usando las ilustraciones actualizadas.
 * Decorativo por defecto; con `label` se anuncia como imagen.
 */
export function Upecito({ expression = 'feliz', pose: _pose = 'abajo', label, className }: { expression?: UpecitoExpression; pose?: UpecitoPose; label?: string; className?: string }) {
  const src = IMAGE_BY_EXPRESSION[expression]
  return (
    <img
      src={src}
      alt={label ?? ''}
      className={cn('block h-auto w-full object-contain', className)}
      role={label ? 'img' : 'presentation'}
      aria-hidden={label ? undefined : true}
      draggable={false}
    />
  )
}
