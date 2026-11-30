import { SignatureEditor, SignatureView } from '@/components/domain/StaffSignature'
import type { StaffSignature } from '@/types'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useAuth } from '@/context/AuthContext'
import { roleLabels, staffRoles } from '@/config/roles'
import { Card, CardHeading } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { FormField, Input, Select } from '@/components/ui/FormField'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { useAction, useQuery, qk } from '@/hooks/useData'
import { services } from '@/services'
import { AvatarUploader } from '@/components/domain/AvatarUploader'
import { useToast } from '@/components/ui/Toast'
import { Link } from 'react-router-dom'
import { fmtDateTime } from '@/utils/dates'
import { campuses, campusLabel, faculties, facultyNames, semesters } from '@/config/academics'
import type { Campus, User } from '@/types'
import { isAdministrative, phoneSchema } from '@/utils/validation'
import { canReserveSpaces } from '@/utils/misc'

/** Facultad y programa son obligatorios para los estudiantes; el personal puede dejarlos vacíos. */
const schemaFor = (required: boolean) =>
  z.object({
    phone: phoneSchema,
    faculty: required ? z.string().min(1, 'Selecciona tu facultad.') : z.string(),
    program: required ? z.string().min(1, 'Selecciona tu programa académico.') : z.string(),
    semester: z.string(),
    campus: z.string(),
    position: z.string().max(120, 'Máximo 120 caracteres.'),
  })
type Values = z.infer<ReturnType<typeof schemaFor>>

const profileValues = (u: User | null): Values => ({
  phone: u?.phone ?? '',
  faculty: u?.faculty ?? '',
  program: u?.faculty ? u.program : '',
  semester: u?.semester ?? '',
  campus: u?.campus ?? '',
  position: u?.position ?? '',
})

const semesterLabel = (s?: string) => (!s ? 'No aplica' : /^\d+$/.test(s) ? `${s}.º semestre` : s)

/** RF06: el perfil muestra los datos institucionales (bloqueados) y permite completar los demás (teléfono, facultad, programa y semestre). */
export default function AccountPage() {
  const { user, setUser, role } = useAuth()
  const toast = useToast()
  const [signature, setSignature] = useState<StaffSignature | null>()
  const [editing, setEditing] = useState(false)
  const requests = useQuery({ queryKey: qk.requests(user?.id), queryFn: () => services.requests.listForUser(user!.id), enabled: !!user })
  const activity = useQuery({ queryKey: [...qk.requests(user?.id), 'activity'], queryFn: () => services.requests.listActivity(), enabled: !!user })
  const form = useForm<Values>({
    resolver: zodResolver(schemaFor(role === 'estudiante' && !isAdministrative(user))),
    defaultValues: profileValues(user),
  })
  const faculty = form.watch('faculty')
  // Los administrativos no son estudiantes: solo registran su teléfono.
  const administrative = isAdministrative(user)
  const staff = staffRoles.includes(role)
  const save = useAction((v: Values) => {
    const campus = v.campus as Campus | ''
    const common = { phone: v.phone, campus, ...(staff ? { position: v.position, ...(signature !== undefined ? { signature } : {}) } : {}) }
    return services.auth.updateProfile(user!.id, administrative ? common : { ...common, faculty: v.faculty, program: v.program, semester: v.semester })
  }, {
    success: 'Datos actualizados.',
    onSuccess: (u) => { setUser(u); setEditing(false) },
  })
  const savePhoto = useAction((photo: File | null) => services.auth.updateProfile(user!.id, { photo }), { success: (u) => (u.photo ? 'Foto de perfil actualizada.' : 'Foto de perfil eliminada.'), onSuccess: (u) => setUser(u) })
  if (!user) return null

  const active = requests.data?.filter((r) => ['Pendiente', 'En revisión', 'Aprobada'].includes(r.status)).length ?? 0

  return (
    <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
      <Card className="h-fit border-t-4 border-t-brand-700">
        <div className="flex items-center gap-3">
          <AvatarUploader name={user.name} photo={user.photo} busy={savePhoto.isPending} onChange={(p) => savePhoto.mutate(p)} onError={(m) => toast(m, 'error')} />
          <div>
            <h2 className="text-lg font-extrabold leading-tight">{user.name}</h2>
            <StatusBadge status={user.active ? 'Activo' : 'Inactivo'} />
          </div>
        </div>
        <p className="mt-3 text-xs text-ink-soft">Toca la foto para cambiarla: JPG, PNG o WEBP de hasta 5 MB.</p>
        <dl className="mt-5 space-y-3 text-sm">
          <div className="rounded-xl bg-tint p-3"><dt className="flex justify-between text-[11px] font-bold uppercase text-ink-soft">Correo institucional <Icon name="lock" size={12} /></dt><dd className="break-all font-semibold">{user.email}</dd></div>
          <div className="rounded-xl bg-tint p-3"><dt className="flex justify-between text-[11px] font-bold uppercase text-ink-soft">Tipo de usuario <Icon name="lock" size={12} /></dt><dd className="font-semibold">{user.userType || roleLabels[role]}</dd></div>
          <div className="rounded-xl bg-tint p-3"><dt className="text-[11px] font-bold uppercase text-ink-soft">Rol en el portal</dt><dd className="font-semibold">{roleLabels[role]}</dd></div>
        </dl>
        <p className="mt-4 flex gap-2 rounded-xl bg-brand-50 p-3 text-xs text-ink-soft"><Icon name="info" size={16} className="shrink-0 text-brand-700" />Los datos institucionales provienen del sistema de la Universidad y no se pueden modificar aquí.</p>
      </Card>

      <div className="space-y-6">
        <Card>
          <CardHeading icon="user" title={administrative ? 'Datos de contacto' : 'Datos académicos y de contacto'} subtitle="Puedes completar o actualizar los datos que no provee el sistema institucional" />
          {editing ? (
            <form onSubmit={form.handleSubmit((v) => save.mutate(v))} className="grid gap-4 sm:grid-cols-2" noValidate>
              <FormField label="Teléfono celular" required error={form.formState.errors.phone?.message}>
                {(p) => <Input {...p} {...form.register('phone')} invalid={p['aria-invalid']} type="tel" inputMode="tel" placeholder="300 123 4567" />}
              </FormField>
              <FormField label="Sede">
                {(p) => <Select {...p} {...form.register('campus')}><option value="">Sin registrar</option>{campuses.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</Select>}
              </FormField>
              {staff && <SignatureEditor initial={user.signature} onChange={setSignature} />}
              {staff && (
                <FormField label="Cargo" hint="Sale en la constancia del préstamo de tablets." error={form.formState.errors.position?.message}>
                  {(p) => <Input {...p} {...form.register('position')} invalid={p['aria-invalid']} placeholder="Ej.: Auxiliar de biblioteca" />}
                </FormField>
              )}
              {!administrative && <>
              <FormField label="Semestre" hint="Elige “No aplica” si no eres estudiante.">
                {(p) => <Select {...p} {...form.register('semester')}><option value="">No aplica</option>{semesters.map((s) => <option key={s} value={s}>{semesterLabel(s)}</option>)}</Select>}
              </FormField>
              <FormField label="Facultad" required={role === 'estudiante'} error={form.formState.errors.faculty?.message}>
                {(p) => (
                  <Select {...p} {...form.register('faculty', { onChange: () => form.setValue('program', '') })} invalid={p['aria-invalid']}>
                    <option value="">Selecciona tu facultad…</option>
                    {facultyNames.map((f) => <option key={f}>{f}</option>)}
                  </Select>
                )}
              </FormField>
              <FormField label="Programa académico" required={role === 'estudiante'} error={form.formState.errors.program?.message}>
                {(p) => (
                  <Select {...p} {...form.register('program')} disabled={!faculty} invalid={p['aria-invalid']}>
                    <option value="">{faculty ? 'Selecciona tu programa…' : 'Primero selecciona una facultad'}</option>
                    {(faculties[faculty] ?? []).map((x) => <option key={x}>{x}</option>)}
                  </Select>
                )}
              </FormField>
              </>}
              <div className="flex gap-2 sm:col-span-2">
                <Button type="submit" icon="check" loading={save.isPending}>Guardar cambios</Button>
                <Button variant="ghost" onClick={() => setEditing(false)}>Cancelar</Button>
              </div>
            </form>
          ) : (
            <>
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-xl bg-tint p-3"><dt className="text-[11px] font-bold uppercase text-ink-soft">Teléfono</dt><dd className="font-semibold">{user.phone || 'Sin registrar'}</dd></div>
                <div className="rounded-xl bg-tint p-3"><dt className="text-[11px] font-bold uppercase text-ink-soft">Sede</dt><dd className="font-semibold">{campusLabel(user.campus) || 'Sin registrar'}</dd></div>
                {staff && user.signature && <SignatureView value={user.signature} />}
                {staff && <div className="rounded-xl bg-tint p-3"><dt className="text-[11px] font-bold uppercase text-ink-soft">Cargo</dt><dd className="font-semibold">{user.position || 'Sin registrar'}</dd></div>}
                {!administrative && <>
                <div className="rounded-xl bg-tint p-3"><dt className="text-[11px] font-bold uppercase text-ink-soft">Semestre</dt><dd className="font-semibold">{semesterLabel(user.semester)}</dd></div>
                <div className="rounded-xl bg-tint p-3"><dt className="text-[11px] font-bold uppercase text-ink-soft">Facultad</dt><dd className="font-semibold">{user.faculty || 'Sin registrar'}</dd></div>
                <div className="rounded-xl bg-tint p-3"><dt className="text-[11px] font-bold uppercase text-ink-soft">Programa académico</dt><dd className="font-semibold">{user.program || 'Sin registrar'}</dd></div>
                </>}
              </dl>
              <Button className="mt-4" variant="soft" icon="pencil" onClick={() => { setSignature(undefined); form.reset(profileValues(user)); setEditing(true) }}>Actualizar datos</Button>
            </>
          )}
        </Card>

        <Card className="bg-brand-50/60">
          <div className="flex flex-wrap items-center gap-4">
            <span className="grid size-12 place-items-center rounded-xl bg-white text-brand-700"><Icon name="clipboard-list" size={22} /></span>
            <div className="flex-1">
              <h2 className="font-extrabold">Tienes {active} solicitudes activas</h2>
              <p className="text-sm text-ink-soft">Consulta estados, radicados y el historial de todos tus servicios en un solo lugar.</p>
            </div>
            <Button to="/mi-espacio/solicitudes" iconRight="arrow-right">Ir a Mis solicitudes</Button>
          </div>
        </Card>

        {!!activity.data?.length && (
          <Card>
            <CardHeading icon="clock" title="Mi actividad" subtitle="Últimos cambios en tus solicitudes" action={<Link to="/mi-espacio/solicitudes" className="text-sm font-bold text-brand-700 hover:underline">Ver solicitudes ›</Link>} />
            <ul className="divide-y divide-line">
              {activity.data.slice(0, 5).map((a, i) => (
                <li key={`${a.at}-${i}`} className="flex flex-wrap items-start justify-between gap-2 py-3 text-sm">
                  <div>
                    <p className="font-bold">{a.service}</p>
                    <p className="text-ink-soft">{a.reason ?? (a.by ? `Por ${a.by}` : '')}</p>
                  </div>
                  <div className="text-right">
                    <StatusBadge status={a.status} />
                    <p className="mt-1 text-xs text-ink-soft">{fmtDateTime(a.at)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <Button to="/mi-espacio/capacitacion/nueva" variant="soft" icon="graduation-cap" full>Solicitar capacitación</Button>
          <Button to="/asesorias" variant="soft" icon="headset" full>Solicitar asesoría</Button>
          {canReserveSpaces(user) ? <Button to="/mi-espacio/reservar" variant="soft" icon="door-open" full>Reservar espacio</Button> : <Button to="/mi-espacio/tablet" variant="soft" icon="tablet" full>Pedir una tablet</Button>}
        </div>
      </div>
    </div>
  )
}
