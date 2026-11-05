import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useAuth } from '@/context/AuthContext'
import { LogoMark } from '@/components/layout/Logo'
import { Card, CardHeading } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { FormField, Input, Select } from '@/components/ui/FormField'
import { useAction } from '@/hooks/useData'
import { services } from '@/services'
import { faculties, facultyNames, semesters } from '@/config/academics'
import { isAdministrative, phoneSchema } from '@/utils/validation'

const schemaFor = (academic: boolean) =>
  z.object({
    faculty: academic ? z.string().min(1, 'Selecciona tu facultad.') : z.string(),
    program: academic ? z.string().min(1, 'Selecciona tu programa académico.') : z.string(),
    semester: z.string(),
    phone: phoneSchema,
    accept: z.literal(true, { message: 'Debes aceptar el reglamento para continuar.' }),
  })
type Schema = ReturnType<typeof schemaFor>
type Values = z.input<Schema>

/** HU-06 / RF06: primera vez. Datos institucionales bloqueados + datos que el usuario completa (los que guarda el backend). */
export default function ProfileCompletePage() {
  const { user, setUser } = useAuth()
  const navigate = useNavigate()
  // Los administrativos no son estudiantes: no se les piden facultad, programa ni semestre.
  const administrative = isAdministrative(user)
  const form = useForm<Values, unknown, z.output<Schema>>({
    resolver: zodResolver(schemaFor(!administrative)),
    defaultValues: { faculty: user?.faculty ?? '', program: user?.faculty ? user.program : '', semester: user?.semester ?? '', phone: user?.phone ?? '', accept: false as unknown as true },
  })
  const { errors } = form.formState
  const faculty = form.watch('faculty')

  const save = useAction(
    (v: z.output<Schema>) =>
      services.auth.updateProfile(user!.id, administrative ? { phone: v.phone, profileComplete: true } : { faculty: v.faculty, program: v.program, semester: v.semester, phone: v.phone, profileComplete: true }),
    { success: 'Perfil guardado. ¡Ya puedes usar los servicios!', onSuccess: (u) => { setUser(u); navigate('/mi-espacio', { replace: true }) } },
  )
  if (!user) return null

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Card className="flex items-center gap-5 bg-tint">
        <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-white shadow-sm"><LogoMark className="size-12" /></span>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-ink-soft">Primer ingreso</p>
          <h1 className="text-2xl font-extrabold">¡Bienvenido/a a BiblioUPC!</h1>
          <p className="text-sm text-ink-soft">Valida y completa tu información académica para habilitar préstamos y reservas.</p>
        </div>
      </Card>

      <form onSubmit={form.handleSubmit((v) => save.mutate(v))} className="space-y-6" noValidate>
        <Card>
          <CardHeading icon="shield-check" title="Credencial institucional verificada" subtitle="Datos sincronizados con la Dirección de Tecnologías de la Información UPC" />
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { label: 'Nombre completo', value: user.name, icon: 'user' },
              { label: 'Tipo de usuario', value: user.userType || 'Sin registrar', icon: 'graduation-cap' },
              { label: 'Correo institucional', value: user.email, icon: 'mail', wide: true },
            ].map((f) => (
              <div key={f.label} className={f.wide ? 'rounded-xl bg-tint p-4 sm:col-span-2' : 'rounded-xl bg-tint p-4'}>
                <p className="mb-1.5 text-xs font-bold text-ink-soft">{f.label} (no modificable)</p>
                <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2.5 text-sm font-semibold"><span className="flex items-center gap-2 break-all"><Icon name={f.icon} size={16} className="text-brand-700" />{f.value}</span><Icon name="lock" size={14} className="shrink-0 text-ink-soft" /></div>
              </div>
            ))}
          </div>
          <p className="mt-3 flex gap-2 text-xs text-ink-soft"><Icon name="info" size={14} className="shrink-0 text-brand-700" /> Si alguno de estos datos presenta inconsistencias, comunícate con Registro y Control.</p>
        </Card>

        {!administrative && <Card>
          <CardHeading icon="graduation-cap" title="Información académica" subtitle="Configura tu perfil para determinar los límites de préstamo y acceso" />
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Facultad" required error={errors.faculty?.message}>
              {(p) => (
                <Select {...p} {...form.register('faculty', { onChange: () => form.setValue('program', '') })} invalid={p['aria-invalid']}>
                  <option value="">Selecciona tu facultad…</option>
                  {facultyNames.map((f) => <option key={f}>{f}</option>)}
                </Select>
              )}
            </FormField>
            <FormField label="Programa académico" required error={errors.program?.message}>
              {(p) => (
                <Select {...p} {...form.register('program')} disabled={!faculty} invalid={p['aria-invalid']}>
                  <option value="">{faculty ? 'Selecciona tu programa…' : 'Primero selecciona una facultad'}</option>
                  {(faculties[faculty] ?? []).map((x) => <option key={x}>{x}</option>)}
                </Select>
              )}
            </FormField>
            <FormField label="Semestre" hint="Elige “No aplica” si no eres estudiante.">
              {(p) => <Select {...p} {...form.register('semester')}><option value="">No aplica</option>{semesters.map((s) => <option key={s} value={s}>{s}.º semestre</option>)}</Select>}
            </FormField>
          </div>
        </Card>}

        <Card>
          <CardHeading icon="bell" title="Contacto para alertas y préstamos" subtitle="Canal directo para recordatorios y confirmaciones" />
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Teléfono celular" required error={errors.phone?.message} hint="Recibirás alertas horas antes del vencimiento.">
              {(p) => <Input {...p} {...form.register('phone')} invalid={p['aria-invalid']} type="tel" inputMode="tel" placeholder="300 123 4567" />}
            </FormField>
          </div>
        </Card>

        <Card className="bg-tint">
          <label className="flex gap-3">
            <input type="checkbox" {...form.register('accept')} aria-invalid={!!errors.accept} className="mt-1 size-5 shrink-0 accent-brand-700" />
            <span>
              <span className="font-bold">Acepto el reglamento general de servicios y préstamos de BiblioUPC <span className="text-red-600">*</span></span>
              <span className="mt-1 block text-sm text-ink-soft">Me comprometo a hacer uso responsable del fondo bibliográfico, las salas, los dispositivos portátiles y los recursos de investigación. (Texto de ejemplo: el reglamento oficial lo define la Biblioteca.)</span>
            </span>
          </label>
          {errors.accept && <p role="alert" className="mt-2 text-xs font-medium text-red-600">{errors.accept.message}</p>}
        </Card>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="ghost" onClick={() => navigate('/')}>Continuar más tarde</Button>
          <Button type="submit" icon="check" size="lg" loading={save.isPending}>Guardar perfil</Button>
        </div>
        <p className="text-center text-xs text-ink-soft">Tus datos se gestionan conforme a la política de tratamiento de datos personales de la Universidad Popular del Cesar y la Ley Estatutaria 1581 de 2012.</p>
      </form>
    </div>
  )
}
