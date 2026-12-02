import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import type { UserTypeName } from '@/types'
import { useAuth } from '@/context/AuthContext'
import { homeByRole } from '@/config/roles'
import { faculties, facultyNames, semesters } from '@/config/academics'
import { LogoFull } from '@/components/layout/Logo'
import { Icon } from '@/components/ui/Icon'
import { Button } from '@/components/ui/Button'
import { FormField, Input, Select } from '@/components/ui/FormField'
import { services } from '@/services'
import { cn } from '@/utils/misc'
import { institutionalEmailSchema, phoneSchema } from '@/utils/validation'

const userTypes: UserTypeName[] = ['Estudiante', 'Docente', 'Administrativo']
const nameSchema = (what: string) => z.string().trim().min(2, `Escribe tus ${what}.`).max(100, 'Máximo 100 caracteres.').regex(/^[\p{L}' -]+$/u, 'Usa solo letras y espacios.')

const accountSchema = z
  .object({
    firstName: nameSchema('nombres'),
    lastName: nameSchema('apellidos'),
    institutionalId: z.string().trim().regex(/^\d{5,15}$/, 'Escribe tu número de documento, solo números (entre 5 y 15 dígitos).'),
    userType: z.enum(['Estudiante', 'Docente', 'Administrativo'], { message: 'Selecciona tu cargo.' }),
    email: institutionalEmailSchema,
    password: z.string().min(8, 'Mínimo 8 caracteres.').regex(/[A-Za-z]/, 'Incluye al menos una letra.').regex(/\d/, 'Incluye al menos un número.'),
    confirm: z.string().min(1, 'Confirma tu contraseña.'),
    phone: phoneSchema,
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Las contraseñas no coinciden.' })
type Account = z.infer<typeof accountSchema>

const academicSchema = z.object({
  faculty: z.string().min(1, 'Selecciona tu facultad.'),
  program: z.string().min(1, 'Selecciona tu programa académico.'),
  semester: z.string().min(1, 'Selecciona tu semestre.'),
})
type Academic = z.infer<typeof academicSchema>

type Step = 'cuenta' | 'academico' | 'listo' | 'pendiente'

/** Aceptación de la política de tratamiento de datos personales (obligatoria: `accept_privacy`). */
export function Agreement({ checked, onChange, error }: { checked: boolean; onChange: (v: boolean) => void; error?: string }) {
  return (
    <div className={cn('rounded-xl border bg-tint p-4 sm:col-span-2', error ? 'border-red-300' : 'border-transparent')}>
      <label className="flex gap-3">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} aria-invalid={!!error} className="mt-1 size-5 shrink-0 accent-brand-700" />
        <span>
          <span className="text-sm font-bold">Acepto la política de tratamiento de datos personales y el reglamento de servicios de BiblioUPC <span className="text-red-600">*</span></span>
          <span className="mt-1 block text-xs text-ink-soft">Mis datos se gestionan conforme a la política de tratamiento de datos personales de la Universidad Popular del Cesar y la Ley 1581 de 2012, y me comprometo a hacer uso responsable de las salas, los dispositivos y los recursos de la Biblioteca. (Texto de ejemplo: la política y el reglamento oficiales los define la Universidad.)</span>
        </span>
      </label>
      {error && <p role="alert" className="mt-2 text-xs font-medium text-red-600">{error}</p>}
    </div>
  )
}

/** Registro de cuentas: paso 1 (datos de la cuenta) y, solo para estudiantes, paso 2 (datos académicos). */
export default function RegisterPage() {
  const { user, signIn } = useAuth()
  // Si llegó desde un servicio (p. ej. el panel de Upecito), al terminar vuelve allí.
  const from = (useLocation().state as { from?: string } | null)?.from
  const [step, setStep] = useState<Step>('cuenta')
  const [serverError, setServerError] = useState('')
  const [show, setShow] = useState(false)
  const [terms, setTerms] = useState(false)
  const [extraErrors, setExtraErrors] = useState<{ terms?: string }>({})
  const account = useForm<Account>({ resolver: zodResolver(accountSchema), defaultValues: { firstName: '', lastName: '', institutionalId: '', userType: undefined, email: '', password: '', confirm: '', phone: '' } })
  const academic = useForm<Academic>({ resolver: zodResolver(academicSchema), defaultValues: { faculty: '', program: '', semester: '' } })
  const userType = account.watch('userType')
  const faculty = academic.watch('faculty')
  const isStudent = userType === 'Estudiante'

  if (user) return <Navigate to={from ?? homeByRole[user.role]} replace />

  const send = async (extra?: Academic) => {
    setServerError('')
    const a = account.getValues()
    try {
      const result = await services.auth.register({ firstName: a.firstName, lastName: a.lastName, institutionalId: a.institutionalId, userType: a.userType, email: a.email, password: a.password, phone: a.phone, privacyAccepted: terms, ...(extra ?? {}) })
      if (!result.active) {
        setStep('pendiente')
        return
      }
    } catch (e) {
      setServerError(e instanceof Error ? e.message : 'No pudimos crear la cuenta. Intenta de nuevo.')
      return
    }
    try {
      await signIn(a.email, a.password)
    } catch {
      setStep('listo')
    }
  }

  const termsError = 'Debes aceptar la política de tratamiento de datos para continuar.'
  const nextFromAccount = account.handleSubmit(async (v) => {
    if (v.userType === 'Estudiante') {
      setServerError('')
      setExtraErrors({})
      setStep('academico')
    } else if (!terms) setExtraErrors({ terms: termsError })
    else await send()
  })
  // El acuerdo se valida junto con los datos académicos.
  const checkExtra = () => {
    const errs = { terms: terms ? undefined : termsError }
    setExtraErrors(errs)
    return !errs.terms
  }
  const finish = academic.handleSubmit((v) => (checkExtra() ? send(v) : undefined), () => { checkExtra() })
  const accept = (v: boolean) => { setTerms(v); if (v) setExtraErrors((e) => ({ ...e, terms: undefined })) }
  const busy = account.formState.isSubmitting || academic.formState.isSubmitting
  const e1 = account.formState.errors
  const e2 = academic.formState.errors

  const passwordField = (name: 'password' | 'confirm', label: string, autoComplete: string) => (
    <FormField label={label} required error={e1[name]?.message} hint={name === 'password' ? 'Mínimo 8 caracteres, con letras y números.' : undefined}>
      {(p) => (
        <div className="relative">
          <Input {...p} {...account.register(name)} invalid={p['aria-invalid']} type={show ? 'text' : 'password'} autoComplete={autoComplete} className="pr-11" />
          <button type="button" aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft"><Icon name={show ? 'eye-off' : 'eye'} /></button>
        </div>
      )}
    </FormField>
  )

  return (
    <div className="grid min-h-screen place-items-center bg-canvas px-4 py-10">
      <div className="w-full max-w-xl">
        <Link to="/login" className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-brand-700"><Icon name="arrow-left" size={16} /> Volver a iniciar sesión</Link>
        <div className="overflow-hidden rounded-2xl border-t-4 border-brand-700 bg-white shadow-xl">
          {step === 'listo' || step === 'pendiente' ? (
            <div className="space-y-5 p-8 text-center">
              <LogoFull className="mx-auto h-14" />
              <span className="mx-auto grid size-16 place-items-center rounded-full bg-brand-50 text-brand-700"><Icon name="check-circle" size={32} /></span>
              <h1 className="text-2xl font-extrabold">{step === 'pendiente' ? 'Tu cuenta está pendiente de validación' : '¡Tu cuenta se creó correctamente!'}</h1>
              <p className="text-sm text-ink-soft">{step === 'pendiente' ? 'Guardamos tu solicitud. Podrás iniciar sesión cuando el administrador valide tu cuenta institucional.' : 'Ya puedes ingresar con tu correo institucional y tu contraseña.'}</p>
              <Button to="/login" size="lg" iconRight="arrow-right">Ir a iniciar sesión</Button>
            </div>
          ) : (
            <form onSubmit={step === 'cuenta' ? nextFromAccount : finish} className="space-y-5 p-8" noValidate>
              <div className="text-center">
                <LogoFull className="mx-auto h-14" />
                <h1 className="mt-5 text-3xl font-extrabold">Crea tu cuenta en BiblioUPC</h1>
                <p className="mt-1 text-sm text-ink-soft">{step === 'cuenta' ? 'Datos de tu cuenta institucional.' : 'Datos académicos y política de datos.'}</p>
              </div>

              <ol aria-label="Pasos del registro" className="flex items-center justify-center gap-3 text-xs font-bold">
                {[
                  { id: 'cuenta', label: 'Tu cuenta' },
                  ...(userType && !isStudent ? [] : [{ id: 'academico', label: 'Datos académicos' }]),
                ].map((s, i, all) => (
                  <li key={s.id} className="flex items-center gap-2">
                    <span className={cn('grid size-6 place-items-center rounded-full', step === s.id ? 'bg-brand-700 text-white' : 'bg-tint text-ink-soft')}>{i + 1}</span>
                    <span className={step === s.id ? 'text-brand-700' : 'text-ink-soft'}>{s.label}</span>
                    {i < all.length - 1 && <span className="h-px w-8 bg-line" aria-hidden />}
                  </li>
                ))}
              </ol>

              {serverError && (
                <p role="alert" className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-800"><Icon name="alert-triangle" size={18} className="mt-0.5 shrink-0" /> {serverError}</p>
              )}

              {step === 'cuenta' ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Nombres" required error={e1.firstName?.message}>{(p) => <Input {...p} {...account.register('firstName')} invalid={p['aria-invalid']} autoComplete="given-name" />}</FormField>
                  <FormField label="Apellidos" required error={e1.lastName?.message}>{(p) => <Input {...p} {...account.register('lastName')} invalid={p['aria-invalid']} autoComplete="family-name" />}</FormField>
                  <FormField label="Número de documento" required error={e1.institutionalId?.message} hint="Tu cédula o tarjeta de identidad, sin puntos.">{(p) => <Input {...p} {...account.register('institutionalId')} invalid={p['aria-invalid']} inputMode="numeric" autoComplete="off" />}</FormField>
                  <FormField label="Vinculación" required error={e1.userType?.message} hint="Coordinadores, directores y decanos: elige docente o administrativo.">
                    {(p) => (
                      <Select {...p} {...account.register('userType')} invalid={p['aria-invalid']}>
                        <option value="">Selecciona…</option>
                        {userTypes.map((t) => <option key={t}>{t}</option>)}
                      </Select>
                    )}
                  </FormField>
                  <FormField label="Correo institucional" required error={e1.email?.message} className="sm:col-span-2">{(p) => <Input {...p} {...account.register('email')} invalid={p['aria-invalid']} type="email" placeholder="nombre.apellido@unicesar.edu.co" autoComplete="email" />}</FormField>
                  {passwordField('password', 'Contraseña', 'new-password')}
                  {passwordField('confirm', 'Confirmar contraseña', 'new-password')}
                  <FormField label="Teléfono celular" required error={e1.phone?.message} hint="10 dígitos, empieza por 3." className="sm:col-span-2">{(p) => <Input {...p} {...account.register('phone')} invalid={p['aria-invalid']} type="tel" inputMode="tel" placeholder="300 123 4567" autoComplete="tel" />}</FormField>
                  {userType && <p className="flex gap-2 rounded-xl bg-brand-50 p-3 text-xs text-brand-900 sm:col-span-2"><Icon name="info" size={16} className="shrink-0" /> {isStudent ? 'En el siguiente paso registras tu programa y tu semestre.' : 'El administrador revisará tu solicitud antes de habilitar el acceso.'}</p>}
                  {userType && !isStudent && <Agreement checked={terms} onChange={accept} error={extraErrors.terms} />}
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Facultad" required error={e2.faculty?.message} className="sm:col-span-2">
                    {(p) => (
                      <Select {...p} {...academic.register('faculty', { onChange: () => academic.setValue('program', '') })} invalid={p['aria-invalid']}>
                        <option value="">Selecciona tu facultad…</option>
                        {facultyNames.map((f) => <option key={f}>{f}</option>)}
                      </Select>
                    )}
                  </FormField>
                  <FormField label="Programa académico" required error={e2.program?.message}>
                    {(p) => (
                      <Select {...p} {...academic.register('program')} disabled={!faculty} invalid={p['aria-invalid']}>
                        <option value="">{faculty ? 'Selecciona tu programa…' : 'Primero selecciona una facultad'}</option>
                        {(faculties[faculty] ?? []).map((x) => <option key={x}>{x}</option>)}
                      </Select>
                    )}
                  </FormField>
                  <FormField label="Semestre" required error={e2.semester?.message}>
                    {(p) => <Select {...p} {...academic.register('semester')} invalid={p['aria-invalid']}><option value="">Selecciona…</option>{semesters.map((s) => <option key={s} value={s}>{s}.º semestre</option>)}</Select>}
                  </FormField>
                  <Agreement checked={terms} onChange={accept} error={extraErrors.terms} />
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                {step === 'academico' ? <Button variant="ghost" icon="arrow-left" onClick={() => { setExtraErrors({}); setStep('cuenta') }}>Atrás</Button> : <span />}
                <Button type="submit" size="lg" loading={busy} iconRight={step === 'cuenta' && (isStudent || !userType) ? 'arrow-right' : 'check'}>
                  {step === 'cuenta' ? (isStudent || !userType ? 'Continuar' : 'Solicitar validación') : 'Crear mi cuenta'}
                </Button>
              </div>
              <p className="text-center text-sm text-ink-soft">¿Ya tienes una cuenta? <Link to="/login" className="font-bold text-brand-700 hover:underline">Inicia sesión</Link></p>
            </form>
          )}
        </div>
        <p className="mt-6 text-center text-xs text-ink-soft">© {new Date().getFullYear()} Universidad Popular del Cesar – BiblioUPC.</p>
      </div>
    </div>
  )
}
