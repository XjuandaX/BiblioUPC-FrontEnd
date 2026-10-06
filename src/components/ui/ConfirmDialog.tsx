import { useState } from 'react'
import { Button } from './Button'
import { Modal } from './Modal'
import { FormField, Textarea } from './FormField'

interface Props {
  open: boolean
  title: string
  message?: string
  confirmLabel?: string
  tone?: 'primary' | 'danger'
  /** Si se indica, se exige un motivo escrito antes de confirmar (rechazos, cancelaciones). */
  reasonLabel?: string
  loading?: boolean
  onConfirm: (reason: string) => void
  onCancel: () => void
  children?: React.ReactNode
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Confirmar', tone = 'primary', reasonLabel, loading, onConfirm, onCancel, children }: Props) {
  const [reason, setReason] = useState('')
  const [touched, setTouched] = useState(false)
  const missing = !!reasonLabel && reason.trim().length < 5

  const close = () => {
    setReason('')
    setTouched(false)
    onCancel()
  }
  const confirm = () => {
    if (missing) return setTouched(true)
    onConfirm(reason.trim())
    setReason('')
    setTouched(false)
  }

  return (
    <Modal
      open={open}
      title={title}
      onClose={close}
      footer={
        <>
          <Button variant="ghost" onClick={close}>Volver</Button>
          <Button variant={tone} loading={loading} onClick={confirm}>{confirmLabel}</Button>
        </>
      }
    >
      {message && <p className="text-sm text-ink-soft">{message}</p>}
      {children}
      {reasonLabel && (
        <FormField label={reasonLabel} required error={touched && missing ? 'Escribe un motivo (mínimo 5 caracteres).' : undefined} className="mt-4">
          {(p) => <Textarea {...p} value={reason} onChange={(e) => setReason(e.target.value)} invalid={p['aria-invalid']} />}
        </FormField>
      )}
    </Modal>
  )
}
