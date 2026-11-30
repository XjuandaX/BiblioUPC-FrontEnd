import { PersonPicker } from './PersonPicker'
import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { EmptyState, LoadingState } from '@/components/ui/States'
import { useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { fmtDateTime } from '@/utils/dates'

/** URL del portal que lleva el token: al escanearla con el celular, el asistente inicia sesión y queda registrado. */
export const attendanceUrl = (token: string) => `${window.location.origin}/asistencia?token=${encodeURIComponent(token)}`

function RegisterPerson({ requestId }: { requestId: number }) {
  const [person, setPerson] = useState('')
  const register = useAction(() => services.attendance.registerPerson(requestId, person), {
    success: 'Asistencia registrada.', invalidate: ['attendance'], onSuccess: () => setPerson(''),
  })
  return <div className="grid gap-2">
    <PersonPicker label="Asistente" value={person} onChange={setPerson} />
    <Button disabled={!person} loading={register.isPending} onClick={() => register.mutate(undefined)}>Registrar asistencia</Button>
  </div>
}

interface Props {
  /** `request_id` de la asesoría o la capacitación (no su id del módulo). null = cerrado. */
  requestId: number | null
  title?: string
  onClose: () => void
}

/**
 * Asistencia con QR (asesorías y capacitaciones aprobadas). El backend entrega un token que vale desde la hora de
 * inicio de la sesión hasta unas horas después; aquí se dibuja como QR y se listan quienes ya lo escanearon.
 */
export function AttendanceQrModal({ requestId, title, onClose }: Props) {
  const open = requestId !== null
  const [image, setImage] = useState('')
  const qr = useQuery({ queryKey: ['attendance', 'qr', requestId], queryFn: () => services.attendance.getQr(requestId!), enabled: open, retry: false, staleTime: 5 * 60_000 })
  const list = useQuery({ queryKey: ['attendance', 'list', requestId], queryFn: () => services.attendance.list(requestId!), enabled: open && qr.isSuccess, refetchInterval: open ? 15_000 : false })

  useEffect(() => {
    setImage('')
    if (!qr.data) return
    let alive = true
    QRCode.toDataURL(attendanceUrl(qr.data.token), { width: 320, margin: 1, errorCorrectionLevel: 'M' })
      .then((url) => alive && setImage(url))
      .catch(() => alive && setImage(''))
    return () => {
      alive = false
    }
  }, [qr.data])

  const now = Date.now()
  const notYet = qr.data && new Date(qr.data.validFrom).getTime() > now
  const expired = qr.data && new Date(qr.data.validUntil).getTime() < now

  return (
    <Modal open={open} size="lg" title="Asistencia con código QR" description={title} onClose={onClose} footer={<Button variant="ghost" onClick={onClose}>Cerrar</Button>}>
      {qr.isLoading ? (
        <LoadingState label="Generando el código…" />
      ) : qr.isError ? (
        <EmptyState icon="info" title="No se pudo generar el código QR" description={qr.error instanceof Error ? qr.error.message : 'Solo se genera para sesiones aprobadas, y lo pide quien atiende o quien gestiona el servicio.'} />
      ) : qr.data && (
        <div className="grid gap-6 sm:grid-cols-[auto_1fr]">
          <div className="text-center">
            {image ? <img src={image} alt="Código QR de asistencia" className="mx-auto size-64 rounded-xl border border-line bg-white p-2" /> : <LoadingState />}
            <p className="mt-2 text-xs text-ink-soft">Los asistentes lo escanean con su celular e inician sesión con su cuenta.</p>
          </div>
          <div className="space-y-3 text-sm">
            <p className={notYet || expired ? 'rounded-xl bg-amber-50 p-3 text-amber-900' : 'rounded-xl bg-brand-50 p-3 text-brand-900'}>
              {notYet ? 'Aún no está abierto: ' : expired ? 'Ya venció: ' : 'Abierto: '}
              sirve desde el <strong>{fmtDateTime(qr.data.validFrom)}</strong> hasta el <strong>{fmtDateTime(qr.data.validUntil)}</strong>.
            </p>
            {open && !notYet && <RegisterPerson key={requestId} requestId={requestId} />}
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="font-bold">Asistentes registrados ({list.data?.length ?? 0})</p>
                <Button size="sm" variant="ghost" icon="refresh" loading={list.isFetching} onClick={() => list.refetch()}>Actualizar</Button>
              </div>
              {list.data?.length ? (
                <ul className="max-h-64 divide-y divide-line overflow-y-auto rounded-xl border border-line/70">
                  {list.data.map((r) => (
                    <li key={`${r.fullName}-${r.createdAt}`} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                      <span><span className="font-semibold">{r.fullName}</span><span className="block text-xs text-ink-soft">{[r.program, r.semester && `semestre ${r.semester}`].filter(Boolean).join(' · ') || '—'}</span></span>
                      <span className="text-xs text-ink-soft">{fmtDateTime(r.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-xl bg-tint p-3 text-ink-soft">{list.isLoading ? 'Consultando…' : 'Nadie ha escaneado el código todavía.'}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </Modal>
  )
}
