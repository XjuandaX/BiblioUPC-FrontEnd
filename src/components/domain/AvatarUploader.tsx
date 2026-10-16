import { useRef, useState } from 'react'
import { cn } from '@/utils/misc'
import { Avatar } from '@/components/ui/Avatar'
import { Icon } from '@/components/ui/Icon'

const MAX_BYTES = 2 * 1024 * 1024

interface Props {
  name: string
  photo?: string
  onChange: (dataUrl: string | undefined) => void
  onError: (message: string) => void
}

/**
 * Cambio de foto de perfil: al pasar el ratón (o enfocar con el teclado) sobre el círculo aparece
 * "Cambiar foto"; se puede hacer clic para elegir un archivo o arrastrar una imagen sobre el círculo.
 */
export function AvatarUploader({ name, photo, onChange, onError }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const read = (file?: File) => {
    if (!file) return
    if (!file.type.startsWith('image/')) return onError('El archivo debe ser una imagen (PNG o JPG).')
    if (file.size > MAX_BYTES) return onError('La imagen no debe superar 2 MB.')
    const reader = new FileReader()
    reader.onload = () => onChange(String(reader.result))
    reader.readAsDataURL(file)
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        aria-label="Cambiar foto de perfil"
        onClick={() => input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); read(e.dataTransfer.files[0]) }}
        className={cn('group relative size-16 shrink-0 overflow-hidden rounded-full', dragging && 'ring-4 ring-lime')}
      >
        <Avatar name={name} photo={photo} className="size-16 text-lg" />
        <span className={cn('absolute inset-0 grid place-items-center bg-ink/60 text-white transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100', dragging ? 'opacity-100' : 'opacity-0')}>
          <Icon name="camera" size={20} />
        </span>
      </button>
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" tabIndex={-1} onChange={(e) => { read(e.target.files?.[0]); e.target.value = '' }} />
      {photo && <button type="button" onClick={() => onChange(undefined)} className="text-xs font-semibold text-red-600 hover:underline">Quitar foto</button>}
    </div>
  )
}
