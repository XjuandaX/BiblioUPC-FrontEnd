import { useState } from 'react'
import { Button } from './Button'
import { Modal } from './Modal'
import { reasonLabels, type TabletCancelCategory } from '@/config/reasonCategories'
import { FormField, Select, Textarea } from './FormField'

interface Props<C extends TabletCancelCategory> {
  categories?: readonly C[]
  open: boolean
  title: string
  message?: string
  confirmLabel?: string
  tone?: 'primary' | 'danger'
  /** Si se indica, se exige un motivo escrito antes de confirmar (rechazos, cancelaciones). */
  reasonLabel?: string
  loading?: boolean
  onConfirm: (reason: string, category?: C) => void
  onCancel: () => void
  children?: React.ReactNode
}

export function ConfirmDialog<C extends TabletCancelCategory>({ categories, open, title, message, confirmLabel = 'Confirmar', tone = 'primary', reasonLabel, loading, onConfirm, onCancel, children }: Props<C>) {
  const [category, setCategory] = useState<C>()
  const [reason, setReason] = useState('')
  const [touched, setTouched] = useState(false)
  const missing = !!reasonLabel && reason.trim().length < 5

  const close = () => {
    setCategory(undefined)
    setReason('')
    setTouched(false)
    onCancel()
  }
  const confirm = () => {
    if (missing) return setTouched(true)
    onConfirm(reason.trim(), category)
    setCategory(undefined)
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
      {categories && (
        <FormField label="Categoría del motivo (opcional)" className="mt-4">
          {(p) => <Select {...p} value={category ?? ''} onChange={(e) => setCategory(categories.find((code) => code === e.target.value))}>
            <option value="">Sin seleccionar</option>
            {categories.map((code) => <option key={code} value={code}>{reasonLabels[code]}</option>)}
          </Select>}
        </FormField>
      )}
      {reasonLabel && (
        <FormField label={reasonLabel} required error={touched && missing ? 'Escribe un motivo (mínimo 5 caracteres).' : undefined} className="mt-4">
          {(p) => <Textarea {...p} value={reason} onChange={(e) => setReason(e.target.value)} invalid={p['aria-invalid']} />}
        </FormField>
      )}
    </Modal>
  )
}
