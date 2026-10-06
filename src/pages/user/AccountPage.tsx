import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useAuth } from '@/context/AuthContext'
import { roleLabels } from '@/config/roles'
import { Card, CardHeading } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { FormField, Input } from '@/components/ui/FormField'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { useAction, useQuery, qk } from '@/hooks/useData'
import { services } from '@/services'
import { initials } from '@/utils/misc'

const schema = z.object({
  phone: z.string().regex(/^\+?[\d\s]{7,16}$/, 'Escribe un teléfono válido (solo números y espacios).'),
  program: z.string().min(3, 'Indica tu programa o dependencia.'),
})
type Values = z.infer<typeof schema>

/** RF06: el perfil muestra los datos institucionales (bloqueados) y permite completar los demás. */
export default function AccountPage() {
  const { user, setUser, role } = useAuth()
  const [editing, setEditing] = useState(false)
  const requests = useQuery({ queryKey: qk.requests(user?.id), queryFn: () => services.requests.listForUser(user!.id), enabled: !!user })
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { phone: user?.phone ?? '', program: user?.program ?? '' } })
  const save = useAction((v: Values) => services.auth.updateProfile(user!.id, v), {
    success: 'Datos actualizados.',
    onSuccess: (u) => { setUser(u); setEditing(false) },
  })
  if (!user) return null

  const active = requests.data?.filter((r) => ['Pendiente', 'En revisión', 'Aprobada'].includes(r.status)).length ?? 0

  return (
    <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
      <Card className="h-fit border-t-4 border-t-brand-700">
        <div className="flex items-center gap-3">
          <span className="grid size-14 place-items-center rounded-full bg-brand-700 text-lg font-bold text-white">{initials(user.name)}</span>
          <div>
            <h2 className="text-lg font-extrabold leading-tight">{user.name}</h2>
            <StatusBadge status={user.active ? 'Activo' : 'Inactivo'} />
          </div>
        </div>
        <dl className="mt-5 space-y-3 text-sm">
          <div className="rounded-xl bg-tint p-3"><dt className="text-[11px] font-bold uppercase text-ink-soft">Programa / dependencia</dt><dd className="font-semibold">{user.program}</dd></div>
          <div className="rounded-xl bg-tint p-3"><dt className="text-[11px] font-bold uppercase text-ink-soft">Tipo de usuario</dt><dd className="font-semibold">{roleLabels[role]}</dd></div>
          <div className="rounded-xl bg-tint p-3"><dt className="flex justify-between text-[11px] font-bold uppercase text-ink-soft">Correo institucional <Icon name="lock" size={12} /></dt><dd className="break-all font-semibold">{user.email}</dd></div>
          <div className="rounded-xl bg-tint p-3"><dt className="text-[11px] font-bold uppercase text-ink-soft">Sede</dt><dd className="font-semibold">{user.campus}</dd></div>
        </dl>
        <p className="mt-4 flex gap-2 rounded-xl bg-brand-50 p-3 text-xs text-ink-soft"><Icon name="info" size={16} className="shrink-0 text-brand-700" />Los datos institucionales provienen del sistema de la Universidad y no se pueden modificar aquí.</p>
      </Card>

      <div className="space-y-6">
        <Card>
          <CardHeading icon="user" title="Datos de contacto" subtitle="Puedes completar o actualizar los datos que no provee el sistema institucional" />
          {editing ? (
            <form onSubmit={form.handleSubmit((v) => save.mutate(v))} className="grid gap-4 sm:grid-cols-2" noValidate>
              <FormField label="Teléfono celular" required error={form.formState.errors.phone?.message}>
                {(p) => <Input {...p} {...form.register('phone')} invalid={p['aria-invalid']} placeholder="+57 300 000 0000" />}
              </FormField>
              <FormField label="Programa o dependencia" required error={form.formState.errors.program?.message}>
                {(p) => <Input {...p} {...form.register('program')} invalid={p['aria-invalid']} />}
              </FormField>
              <div className="flex gap-2 sm:col-span-2">
                <Button type="submit" icon="check" loading={save.isPending}>Guardar cambios</Button>
                <Button variant="ghost" onClick={() => setEditing(false)}>Cancelar</Button>
              </div>
            </form>
          ) : (
            <>
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-xl bg-tint p-3"><dt className="text-[11px] font-bold uppercase text-ink-soft">Teléfono</dt><dd className="font-semibold">{user.phone || 'Sin registrar'}</dd></div>
                <div className="rounded-xl bg-tint p-3"><dt className="text-[11px] font-bold uppercase text-ink-soft">Programa o dependencia</dt><dd className="font-semibold">{user.program}</dd></div>
              </dl>
              <Button className="mt-4" variant="soft" icon="pencil" onClick={() => setEditing(true)}>Actualizar datos de contacto</Button>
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

        <div className="grid gap-4 sm:grid-cols-3">
          <Button to="/mi-espacio/capacitacion/nueva" variant="soft" icon="graduation-cap" full>Solicitar capacitación</Button>
          <Button to="/asesorias" variant="soft" icon="headset" full>Agendar asesoría</Button>
          <Button to="/mi-espacio/reservar" variant="soft" icon="door-open" full>Reservar espacio</Button>
        </div>
      </div>
    </div>
  )
}
