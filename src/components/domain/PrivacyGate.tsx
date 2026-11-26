import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/components/ui/Toast'
import { services } from '@/services'

/**
 * Política de tratamiento de datos. Si el perfil trae `privacy_acceptance_required` (cuentas creadas antes del registro,
 * o la administración cambió la versión de la política), se muestra la política y no se puede seguir sin aceptarla.
 */
export function PrivacyGate() {
  const { user, setUser, signOut } = useAuth()
  const toast = useToast()
  const [checked, setChecked] = useState(false)
  const [saving, setSaving] = useState(false)
  // Escape cierra el <dialog> nativo: se vuelve a montar para que no se pueda seguir sin aceptar.
  const [nonce, setNonce] = useState(0)
  if (!user?.privacyRequired) return null

  const accept = async () => {
    setSaving(true)
    try {
      setUser(await services.auth.acceptPrivacy())
      toast('Gracias. Registramos tu aceptación de la política de datos.')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo registrar la aceptación.', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      key={nonce}
      open
      title="Política de tratamiento de datos personales"
      description="Para seguir usando BiblioUPC debes aceptar la versión vigente de la política."
      onClose={() => setNonce((n) => n + 1)}
      footer={
        <>
          <Button variant="ghost" onClick={() => void signOut()}>Cerrar sesión</Button>
          <Button icon="check" disabled={!checked} loading={saving} onClick={accept}>Aceptar y continuar</Button>
        </>
      }
    >
      <div className="space-y-3 text-sm text-ink-soft">
        <p>La Universidad Popular del Cesar trata tus datos personales (nombre, documento, correo, teléfono y datos académicos) para prestarte los servicios de la Biblioteca: reservas, asesorías, capacitaciones, préstamos, avisos por correo y estadísticas de uso.</p>
        <p>Puedes conocer, actualizar y rectificar tus datos, y consultar la política completa, conforme a la Ley 1581 de 2012. (Texto de ejemplo: la política oficial la define la Universidad.)</p>
        <label className="flex gap-3 rounded-xl bg-tint p-3 text-ink">
          <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-brand-700" />
          <span className="font-semibold">He leído y acepto la política de tratamiento de datos personales.</span>
        </label>
      </div>
    </Modal>
  )
}
