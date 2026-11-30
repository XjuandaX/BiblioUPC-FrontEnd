import { useRef, useState, type PointerEvent } from 'react'
import type { StaffSignature } from '@/types'
import { Button } from '@/components/ui/Button'

export function SignatureView({ value }: { value: StaffSignature }) {
  return <svg role="img" aria-label="Firma del responsable" viewBox={`0 0 ${value.width} ${value.height}`} className="h-16 max-w-full"><path d={value.path} fill="none" stroke="currentColor" strokeWidth="2" /></svg>
}

export function SignatureEditor({ initial, onChange }: { initial?: StaffSignature | null; onChange: (s: StaffSignature | null) => void }) {
  const [path, setPath] = useState(initial?.path ?? '')
  const drawing = useRef<number | null>(null)
  const width = initial?.width ?? 400
  const height = initial?.height ?? 120
  function point(e: PointerEvent<SVGSVGElement>, command: string) {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = Math.round(Math.max(0, Math.min(width, (e.clientX - rect.left) * width / rect.width)))
    const y = Math.round(Math.max(0, Math.min(height, (e.clientY - rect.top) * height / rect.height)))
    const next = (path + ' ' + command + x + ' ' + y).trim()
    if (next.length > 60000) return
    setPath(next)
    onChange({ path: next, width, height, signed_at: new Date().toISOString() })
  }
  return <div className="space-y-2"><p className="font-semibold">Firma para constancias</p>
    <svg aria-label="Dibuja tu firma" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="h-28 w-full touch-none rounded-xl border bg-white"
      onPointerDown={(e) => { if (!e.isPrimary) return; e.currentTarget.setPointerCapture(e.pointerId); drawing.current = e.pointerId; point(e, 'M') }}
      onPointerMove={(e) => { if (drawing.current === e.pointerId) point(e, 'L') }}
      onLostPointerCapture={() => { drawing.current = null }}>
      <path d={path} fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
    <Button type="button" variant="ghost" onClick={() => { setPath(''); onChange(null) }}>Borrar firma</Button>
  </div>
}
