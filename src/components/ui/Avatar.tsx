import { cn, initials } from '@/utils/misc'
import { SafeImage } from './SafeImage'

/** Foto de perfil o, si no hay o no carga, las iniciales del usuario. */
export function Avatar({ name, photo, className }: { name: string; photo?: string; className?: string }) {
  const letters = <span aria-hidden="true" className={cn('grid size-10 place-items-center rounded-full bg-brand-700 text-sm font-bold text-white', className)}>{initials(name)}</span>
  return <SafeImage src={photo} alt={`Foto de ${name}`} className={cn('size-10 rounded-full object-cover', className)} fallback={letters} />
}
