import { useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/utils/misc'
import { SafeImage } from '@/components/ui/SafeImage'

const MAX_BYTES = 3 * 1024 * 1024

interface Props {
  label: string
  value?: string
  onChange: (dataUrl: string) => void
  /** Texto de ayuda bajo la etiqueta. */
  hint?: string
  /** Error de validación del formulario (p. ej. campo obligatorio). */
  error?: string
  required?: boolean
  /** Nombre de lo que se sube en los botones ("foto", "imagen del carné"…). */
  noun?: string
}

/**
 * Selector de fotografía con vista previa. Acepta clic o arrastrar y soltar (PNG, JPG o WebP, máx. 3 MB).
 * Hoy devuelve una data URL; con el backend se enviará el archivo (multipart) en lugar de este texto.
 */
export function PhotoField({ label, value, onChange, hint, error: formError, required, noun = 'foto' }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)

  const read = (file?: File) => {
    if (!file) return
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) return setError('Usa una imagen PNG, JPG o WebP.')
    if (file.size > MAX_BYTES) return setError('La imagen no debe superar 3 MB.')
    setError('')
    const reader = new FileReader()
    reader.onload = () => onChange(String(reader.result))
    reader.readAsDataURL(file)
  }

  return (
    <div>
      <p className="mb-1.5 text-sm font-semibold">{label}{required && <span className="text-red-600"> *</span>}</p>
      {hint && <p className="-mt-1 mb-1.5 text-xs text-ink-soft">{hint}</p>}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); read(e.dataTransfer.files[0]) }}
        className={cn('flex flex-wrap items-center gap-4 rounded-xl border-2 border-dashed p-3', dragging ? 'border-brand-600 bg-brand-50' : formError && !value ? 'border-red-300' : 'border-line')}
      >
        {value ? (
          <SafeImage src={value} alt={`Vista previa: ${label.toLowerCase()}`} className="h-24 w-36 rounded-lg object-cover" fallback={<div className="grid h-24 w-36 place-items-center rounded-lg bg-amber-50 p-2 text-center text-xs text-amber-900">Imagen no disponible en el servidor</div>} />
        ) : (
          <div className="grid h-24 w-36 place-items-center rounded-lg bg-tint text-ink-soft"><Icon name="upload" size={24} /></div>
        )}
        <div className="space-y-2 text-sm">
          <p className="text-ink-soft">Arrastra una imagen aquí o elige un archivo.</p>
          <div className="flex gap-2">
            <Button size="sm" variant="soft" icon="upload" onClick={() => input.current?.click()}>{value ? `Cambiar ${noun}` : `Subir ${noun}`}</Button>
            {value && <Button size="sm" variant="dangerSoft" icon="trash" onClick={() => onChange('')}>Quitar</Button>}
          </div>
        </div>
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" tabIndex={-1} onChange={(e) => { read(e.target.files?.[0]); e.target.value = '' }} />
      </div>
      {(error || (!value && formError)) && <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">{error || formError}</p>}
    </div>
  )
}
