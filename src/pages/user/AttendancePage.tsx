import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { AttendanceRecord } from '@/types'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { FormField, Input } from '@/components/ui/FormField'
import { useAction } from '@/hooks/useData'
import { services } from '@/services'
import { fmtDateTime } from '@/utils/dates'

/** Extrae el token si se pega la URL completa del QR (…/asistencia?token=…) en lugar del token. */
const tokenOf = (text: string) => {
  const value = text.trim()
  try {
    return new URL(value).searchParams.get('token') ?? value
  } catch {
    return value
  }
}

/**
 * Registro de asistencia con QR. El QR lleva a esta página con `?token=…`; con la sesión iniciada, la asistencia se
 * registra sola. También se puede pegar el contenido del código a mano.
 */
export default function AttendancePage() {
  const [params] = useSearchParams()
  const [text, setText] = useState(params.get('token') ?? '')
  const [done, setDone] = useState<{ record: AttendanceRecord; created: boolean } | null>(null)
  const [error, setError] = useState('')
  const sent = useRef(false)

  const scan = useAction((token: string) => services.attendance.scan(token), {
    invalidate: ['attendance'],
    onSuccess: (r) => { setDone(r); setError('') },
    onError: (e) => { setError(e.message); return true },
  })

  // Al llegar desde el QR, se registra de inmediato (una sola vez).
  useEffect(() => {
    const token = params.get('token')
    if (token && !sent.current) {
      sent.current = true
      scan.mutate(token)
    }
  }, [params, scan])

  return (
    <div className="mx-auto max-w-lg py-6">
      <Card className="text-center">
        <span className={`mx-auto grid size-14 place-items-center rounded-full ${done ? 'bg-brand-100 text-brand-700' : 'bg-tint text-brand-700'}`}><Icon name={done ? 'check-circle' : 'qr-code'} size={30} /></span>
        {done ? (
          <>
            <h1 className="mt-4 text-2xl font-extrabold">{done.created ? '¡Asistencia registrada!' : 'Ya estabas registrado/a'}</h1>
            <p className="mt-2 text-ink-soft">{done.record.fullName}</p>
            <p className="text-sm text-ink-soft">Registro: {fmtDateTime(done.record.createdAt)}</p>
            <Button className="mt-6" to="/mi-espacio/solicitudes">Ir a Mis solicitudes</Button>
          </>
        ) : (
          <>
            <h1 className="mt-4 text-2xl font-extrabold">Registrar asistencia</h1>
            <p className="mt-2 text-sm text-ink-soft">Escanea el código QR que muestra quien dirige la asesoría o la capacitación. Si no se abrió solo, pega aquí su contenido.</p>
            {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-left text-sm text-red-800">{error} El código sirve desde la hora de inicio de la sesión y durante unas horas.</p>}
            <form className="mt-5 space-y-4 text-left" onSubmit={(e) => { e.preventDefault(); if (text.trim()) scan.mutate(tokenOf(text)) }}>
              <FormField label="Contenido del código QR">{(p) => <Input {...p} value={text} onChange={(e) => setText(e.target.value)} placeholder="Pega el enlace o el código" />}</FormField>
              <Button type="submit" full icon="check" loading={scan.isPending} disabled={!text.trim()}>Registrar mi asistencia</Button>
            </form>
          </>
        )}
      </Card>
    </div>
  )
}
