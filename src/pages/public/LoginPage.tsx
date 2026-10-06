import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useAuth } from '@/context/AuthContext'
import { allRoles, homeByRole, roleLabels } from '@/config/roles'
import { demoUserByRole } from '@/mocks/users'
import { mockUsers } from '@/mocks/users'
import { LogoMark } from '@/components/layout/Logo'
import { Icon } from '@/components/ui/Icon'
import { Button } from '@/components/ui/Button'
import { FormField, Input } from '@/components/ui/FormField'

const schema = z.object({
  email: z.string().trim().min(1, 'Escribe tu correo institucional.').email('El correo no tiene un formato válido.').refine((v) => v.toLowerCase().endsWith('@unicesar.edu.co'), 'Usa tu correo institucional (@unicesar.edu.co).'),
  password: z.string().min(1, 'Escribe tu contraseña.'),
})
type Values = z.infer<typeof schema>

/**
 * Inicio de sesión institucional (HU-05) — maqueta.
 * Valida el formulario, muestra estados de carga y error y redirige al destino.
 * No hay autenticación real: la implementación de `services.auth.signIn` la reemplaza el backend.
 */
export default function LoginPage() {
  const { user, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as { from?: string; expired?: boolean } | null
  const [show, setShow] = useState(false)
  const [help, setHelp] = useState(false)
  const [serverError, setServerError] = useState('')
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } })
  const { errors, isSubmitting } = form.formState

  if (user) return <Navigate to={state?.from ?? homeByRole[user.role]} replace />

  const submit = form.handleSubmit(async (v) => {
    setServerError('')
    try {
      const u = await signIn(v.email, v.password)
      navigate(state?.from ?? homeByRole[u.role], { replace: true })
    } catch (e) {
      setServerError(e instanceof Error ? e.message : 'No pudimos iniciar sesión. Intenta de nuevo.')
    }
  })

  const fillDemo = (role: keyof typeof demoUserByRole) => {
    const u = mockUsers.find((x) => x.id === demoUserByRole[role])
    if (!u) return
    form.setValue('email', u.email, { shouldValidate: true })
    form.setValue('password', 'demo', { shouldValidate: true })
    setServerError('')
  }

  return (
    <div className="grid min-h-screen place-items-center bg-canvas px-4 py-10">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-brand-700"><Icon name="arrow-left" size={16} /> Volver al portal CRAI</Link>
        <div className="overflow-hidden rounded-2xl border-t-4 border-brand-700 bg-white shadow-xl">
          <form onSubmit={submit} className="space-y-5 p-8" noValidate>
            <div className="text-center">
              <LogoMark className="mx-auto size-16" />
              <p className="mt-2 text-xl font-extrabold text-brand-700">CRAI | BIBLIOTECA</p>
              <p className="text-xs font-semibold uppercase text-ink-soft">Universidad Popular del Cesar</p>
              <h1 className="mt-5 text-3xl font-extrabold">Ingresa al CRAI</h1>
              <p className="mt-1 text-sm text-ink-soft">Utiliza tus credenciales institucionales para acceder a los servicios del CRAI.</p>
            </div>

            {state?.expired ? (
              <p role="status" className="flex gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-900"><Icon name="clock" size={16} className="mt-0.5 shrink-0" /> Tu sesión expiró. Inicia sesión de nuevo para continuar.</p>
            ) : (
              <p className="flex gap-2 rounded-xl bg-tint p-3 text-xs text-ink-soft"><Icon name="info" size={16} className="mt-0.5 shrink-0 text-brand-700" /> El acceso a determinadas solicitudes y servicios requiere autenticación institucional.</p>
            )}

            {serverError && (
              <p role="alert" className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-800"><Icon name="alert-triangle" size={18} className="mt-0.5 shrink-0" /> {serverError}</p>
            )}

            <FormField label="Correo institucional" error={errors.email?.message}>
              {(p) => <Input {...p} {...form.register('email')} invalid={p['aria-invalid']} type="email" placeholder="nombre.apellido@unicesar.edu.co" autoComplete="username" />}
            </FormField>
            <FormField label="Contraseña" error={errors.password?.message}>
              {(p) => (
                <div className="relative">
                  <Input {...p} {...form.register('password')} invalid={p['aria-invalid']} type={show ? 'text' : 'password'} placeholder="Introduce tu contraseña institucional" autoComplete="current-password" className="pr-11" />
                  <button type="button" aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft"><Icon name={show ? 'eye-off' : 'eye'} /></button>
                </div>
              )}
            </FormField>

            <Button type="submit" full size="lg" loading={isSubmitting} iconRight="arrow-right">Iniciar sesión</Button>

            <button type="button" onClick={() => setHelp((h) => !h)} aria-expanded={help} className="mx-auto flex items-center gap-2 text-sm font-semibold text-brand-700"><Icon name="info" size={16} /> ¿Necesitas ayuda para acceder?</button>
            {help && (
              <p className="rounded-xl bg-tint p-3 text-xs text-ink-soft">Ingresa con el mismo correo y contraseña de tu cuenta institucional. Si olvidaste tu contraseña o tu cuenta está bloqueada, comunícate con la Dirección de Tecnologías de la Información (datos de contacto por definir).</p>
            )}

            <fieldset className="rounded-xl border border-dashed border-amber-400 bg-amber-50 p-3">
              <legend className="px-1 text-xs font-bold text-amber-800">Demostración: llenar con un usuario de ejemplo</legend>
              <p className="mb-2 text-[11px] text-amber-900">Cualquier contraseña funciona con un correo de ejemplo. Prueba también un correo inexistente para ver el error.</p>
              <div className="flex flex-wrap gap-1.5">
                {allRoles.filter((r) => r !== 'visitante').map((r) => (
                  <button key={r} type="button" onClick={() => fillDemo(r)} className="rounded-full bg-white px-3 py-1 text-xs font-bold text-ink-soft hover:bg-brand-100">{roleLabels[r]}</button>
                ))}
              </div>
            </fieldset>
          </form>
        </div>
        <p className="mt-6 text-center text-xs text-ink-soft">© {new Date().getFullYear()} Universidad Popular del Cesar – CRAI Biblioteca. Prototipo.</p>
      </div>
    </div>
  )
}
