import type { Space } from '@/types'
import { cn } from '@/utils/misc'
import { Icon } from '@/components/ui/Icon'
import { StatusBadge } from '@/components/ui/StatusBadge'

/** Foto del espacio; mientras no haya fotografía real muestra un marcador. */
export function SpacePhoto({ space, className }: { space: Pick<Space, 'photo' | 'name'>; className?: string }) {
  return space.photo ? (
    <img src={space.photo} alt={space.name} className={cn('object-cover', className)} />
  ) : (
    <div className={cn('grid place-items-center bg-gradient-to-br from-brand-100 to-lime-soft text-brand-700', className)} role="img" aria-label={`Sin fotografía: ${space.name}`}>
      <Icon name="door-open" size={32} />
    </div>
  )
}

interface Props {
  space: Space
  selected?: boolean
  onSelect?: () => void
}

export function SpaceCard({ space, selected, onSelect }: Props) {
  const unavailable = space.status !== 'Activo'
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        'group overflow-hidden rounded-2xl border-2 bg-white text-left transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg',
        selected ? 'border-brand-700 shadow-md ring-2 ring-brand-600/20' : 'border-line/70 hover:border-brand-300',
      )}
    >
      <SpacePhoto space={space} className="h-28 w-full" />
      <div className="space-y-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-bold leading-tight">{space.name}</h3>
          {unavailable && <StatusBadge status={space.status} />}
        </div>
        <p className="text-xs text-ink-soft">{[space.location, `Capacidad: ${space.capacity} personas`].filter(Boolean).join(' · ')}</p>
        <ul className="flex flex-wrap gap-1.5">
          {space.features.map((f) => (
            <li key={f} className="rounded-md bg-tint px-2 py-0.5 text-[11px] font-semibold text-ink-soft">{f}</li>
          ))}
        </ul>
      </div>
    </button>
  )
}
