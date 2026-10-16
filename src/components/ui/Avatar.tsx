import { cn, initials } from '@/utils/misc'

/** Foto de perfil o iniciales del usuario. */
export function Avatar({ name, photo, className }: { name: string; photo?: string; className?: string }) {
  return photo ? (
    <img src={photo} alt={`Foto de ${name}`} className={cn('size-10 rounded-full object-cover', className)} />
  ) : (
    <span aria-hidden="true" className={cn('grid size-10 place-items-center rounded-full bg-brand-700 text-sm font-bold text-white', className)}>{initials(name)}</span>
  )
}
