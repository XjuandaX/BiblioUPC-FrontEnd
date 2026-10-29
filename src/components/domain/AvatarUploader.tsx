import { useRef, useState } from 'react'
import { cn } from '@/utils/misc'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'

const MAX_BYTES = 2 * 1024 * 1024

interface Props {
  name: string
  photo?: string
  onChange: (dataUrl: string | undefined) => void
  onError: (message: string) => void
}

/**
 * Foto de perfil. Sin foto: al hacer clic (o arrastrar una imagen) se elige un archivo.
 * Con foto: al hacer clic se abre una ventana con la imagen ampliada y dos opciones, cambiarla o eliminarla.
 */
export function AvatarUploader({ name, photo, onChange, onError }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [viewing, setViewing] = useState(false)

  const read = (file?: File) => {
    if (!file) return
    if (!file.type.startsWith('image/')) return onError('El archivo debe ser una imagen (PNG o JPG).')
    if (file.size > MAX_BYTES) return onError('La imagen no debe superar 2 MB.')
    const reader = new FileReader()
    reader.onload = () => {
      onChange(String(reader.result))
      setViewing(false)
    }
    reader.readAsDataURL(file)
  }

  return (
    <>
      <button
        type="button"
        aria-label={photo ? 'Ver foto de perfil' : 'Agregar foto de perfil'}
        onClick={() => (photo ? setViewing(true) : input.current?.click())}
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); read(e.dataTransfer.files[0]) }}
        className={cn('group relative size-16 shrink-0 overflow-hidden rounded-full', dragging && 'ring-4 ring-lime')}
      >
        <Avatar name={name} photo={photo} className="size-16 text-lg" />
        <span className={cn('absolute inset-0 grid place-items-center bg-ink/60 text-white transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100', dragging ? 'opacity-100' : 'opacity-0')}>
          <Icon name={photo ? 'eye' : 'camera'} size={20} />
        </span>
      </button>
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" tabIndex={-1} onChange={(e) => { read(e.target.files?.[0]); e.target.value = '' }} />

      <Modal
        open={viewing && !!photo}
        title="Foto de perfil"
        onClose={() => setViewing(false)}
        footer={
          <>
            <Button variant="dangerSoft" icon="trash" onClick={() => { onChange(undefined); setViewing(false) }}>Eliminar foto</Button>
            <Button icon="camera" onClick={() => input.current?.click()}>Cambiar por otra</Button>
          </>
        }
      >
        <div className="grid place-items-center rounded-2xl bg-tint p-4">
          <img src={photo} alt={`Foto de perfil de ${name}`} className="max-h-[55vh] w-full max-w-sm rounded-2xl object-cover shadow-md" />
        </div>
        <p className="mt-3 text-center text-sm font-semibold text-ink">{name}</p>
      </Modal>
    </>
  )
}
