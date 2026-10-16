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

const userTypes = ['Estudiante de pregrado', 'Estudiante de posgrado', 'Docente', 'Administrativo']
const campuses = ['Sede Sabanas (Valledupar)', 'Otra sede']

const schema = z.object({
  name: z.string().trim().min(5, 'Escribe tu nombre completo (mínimo 5 caracteres).'),
  userType: z.string().min(1, 'Selecciona el tipo de usuario.'),
  campus: z.string().min(1, 'Selecciona tu sede.'),
  program: z.string().trim().min(3, 'Indica tu programa académico o dependencia.'),
  phone: z.string().regex(/^\+?[\d\s]{7,16}$/, 'Escribe un teléfono válido (solo números y espacios).'),
  backupEmail: z.union([z.literal(''), z.string().email('El correo de respaldo no es válido.')]),
  accept: z.literal(true, { message: 'Debes aceptar el reglamento para continuar.' }),
})
type Values = z.input<typeof schema>

/** HU-06 / RF06: primera vez. Datos institucionales bloqueados + datos que el usuario completa. */
export default function ProfileCompletePage() {
  const { user, setUser } = useAuth()
  const navigate = useNavigate()
  const form = useForm<Values, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: user?.name ?? '', userType: user?.userType ?? '', campus: campuses.includes(user?.campus ?? '') ? user!.campus : '', program: user?.program ?? '', phone: user?.phone ?? '', backupEmail: user?.backupEmail ?? '', accept: false as unknown as true },
  })
  const { errors } = form.formState

  const save = useAction(
    (v: z.output<typeof schema>) => services.auth.updateProfile(user!.id, { name: v.name, userType: v.userType, campus: v.campus, program: v.program, phone: v.phone, backupEmail: v.backupEmail || undefined, profileComplete: true }),
    { success: 'Perfil guardado. ¡Ya puedes usar los servicios!', onSuccess: (u) => { setUser(u); navigate('/mi-espacio', { replace: true }) } },
  )
  if (!user) return null

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Card className="flex items-center gap-5 bg-tint">
        <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-white shadow-sm"><LogoMark className="size-12" /></span>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-ink-soft">Primer ingreso</p>
          <h1 className="text-2xl font-extrabold">¡Bienvenido/a a la Biblioteca UPC!</h1>
          <p className="text-sm text-ink-soft">Valida y completa tu información académica para habilitar préstamos y reservas.</p>
        </div>
      </Card>

      <form onSubmit={form.handleSubmit((v) => save.mutate(v))} className="space-y-6" noValidate>
        <Card>
          <CardHeading icon="shield-check" title="Credencial institucional verificada" subtitle="Datos sincronizados con la Dirección de Tecnologías de la Información UPC" />
          <div className="rounded-xl bg-tint p-4">
            <p className="mb-1.5 text-xs font-bold text-ink-soft">Correo institucional (no modificable)</p>
            <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2.5 text-sm font-semibold"><span className="flex items-center gap-2 break-all"><Icon name="mail" size={16} className="text-brand-700" />{user.email}</span><Icon name="lock" size={14} className="shrink-0 text-ink-soft" /></div>
          </div>
          <p className="mt-3 flex gap-2 text-xs text-ink-soft"><Icon name="info" size={14} className="shrink-0 text-brand-700" /> Si tu correo presenta inconsistencias, comunícate con Registro y Control.</p>
        </Card>

        <Card>
          <CardHeading icon="graduation-cap" title="Información académica y dependencia" subtitle="Configura tu perfil para determinar los límites de préstamo y acceso" />
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Nombre completo oficial" required error={errors.name?.message} hint="Verifica la correcta acentuación de tus apellidos." className="sm:col-span-2">
              {(p) => <Input {...p} {...form.register('name')} invalid={p['aria-invalid']} />}
            </FormField>
            <FormField label="Tipo de usuario institucional" required error={errors.userType?.message}>
              {(p) => <Select {...p} {...form.register('userType')} invalid={p['aria-invalid']}><option value="">Selecciona…</option>{userTypes.map((t) => <option key={t}>{t}</option>)}</Select>}
            </FormField>
            <FormField label="Sede de adscripción principal" required error={errors.campus?.message}>
              {(p) => <Select {...p} {...form.register('campus')} invalid={p['aria-invalid']}><option value="">Selecciona…</option>{campuses.map((t) => <option key={t}>{t}</option>)}</Select>}
            </FormField>
            <FormField label="Programa académico o facultad" required error={errors.program?.message} className="sm:col-span-2">
              {(p) => <Input {...p} {...form.register('program')} invalid={p['aria-invalid']} placeholder="Ej.: Ingeniería de Sistemas – Facultad de Ingenierías y Tecnologías" />}
            </FormField>
          </div>
        </Card>

        <Card>
          <CardHeading icon="bell" title="Contacto para alertas y préstamos" subtitle="Canales directos para recordatorios y confirmaciones" />
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Teléfono celular" required error={errors.phone?.message} hint="Recibirás alertas horas antes del vencimiento.">
              {(p) => <Input {...p} {...form.register('phone')} invalid={p['aria-invalid']} type="tel" placeholder="+57 300 000 0000" />}
            </FormField>
            <FormField label="Correo electrónico de respaldo (opcional)" error={errors.backupEmail?.message} hint="Copia adicional para avisos de disponibilidad.">
              {(p) => <Input {...p} {...form.register('backupEmail')} invalid={p['aria-invalid']} type="email" placeholder="personal@ejemplo.com" />}
            </FormField>
          </div>
        </Card>

        <Card className="bg-tint">
          <label className="flex gap-3">
            <input type="checkbox" {...form.register('accept')} aria-invalid={!!errors.accept} className="mt-1 size-5 shrink-0 accent-brand-700" />
            <span>
              <span className="font-bold">Acepto el reglamento general de servicios y préstamos de la Biblioteca UPC <span className="text-red-600">*</span></span>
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
