import { useMemo, useState } from 'react'
import type { Role, User } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, DashboardCard } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { DataTable } from '@/components/ui/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { Modal } from '@/components/ui/Modal'
import { Input, Select } from '@/components/ui/FormField'
import { useAuth } from '@/context/AuthContext'
import { allRoles, roleLabels } from '@/config/roles'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { cn, initials } from '@/utils/misc'

const assignable = allRoles.filter((r) => r !== 'visitante')
const roleHelp: Record<string, string> = {
  estudiante: 'Acceso básico: reservas, solicitudes y consulta de servicios.',
  docente: 'Igual que estudiante, orientado a capacitaciones grupales.',
  administrativo: 'Acceso básico para personal administrativo.',
  facilitador: 'Imparte capacitaciones y atiende asesorías especializadas.',
  biblioteca: 'Aprobación y gestión de reservas, capacitaciones, bloqueos y tablets.',
  administrador: 'Gestión de contenidos, usuarios, configuración y estadísticas.',
}

/** RF07: asignar o retirar roles. La verificación real de permisos la hará el backend. */
export default function UsersAdminPage() {
  const { user: me } = useAuth()
  const [text, setText] = useState('')
  const [roleFilter, setRoleFilter] = useState<Role | 'todos'>('todos')
  const [selected, setSelected] = useState<User | null>(null)
  const [role, setRole] = useState<Role>('estudiante')

  const query = useQuery({ queryKey: qk.users, queryFn: () => services.users.list() })
  const setRoleMut = useAction((v: { id: string; role: Role }) => services.users.setRole(v.id, v.role), { success: 'Rol actualizado.', invalidate: ['users'], onSuccess: () => setSelected(null) })
  const toggle = useAction((u: User) => services.users.setActive(u.id, !u.active), { success: 'Estado actualizado.', invalidate: ['users'] })

  const rows = useMemo(
    () => (query.data ?? []).filter((u) => (roleFilter === 'todos' || u.role === roleFilter) && (!text || `${u.name} ${u.email}`.toLowerCase().includes(text.toLowerCase()))),
    [query.data, text, roleFilter],
  )
  const all = query.data ?? []
  const open = (u: User) => { setSelected(u); setRole(u.role) }

  return (
    <>
      <PageHeader title="Usuarios y roles" description="Administra los roles y permisos de los usuarios según sus funciones autorizadas." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <DashboardCard label="Usuarios registrados" value={all.length} icon="users" tone="brand" />
        <DashboardCard label="Roles operativos" value={all.filter((u) => ['facilitador', 'biblioteca', 'administrador'].includes(u.role)).length} icon="shield-check" tone="violet" hint="Facilitadores, biblioteca y administradores" />
        <DashboardCard label="Facilitadores" value={all.filter((u) => u.role === 'facilitador').length} icon="headset" tone="cyan" />
      </div>

      <Card className="mb-4 grid gap-3 sm:grid-cols-2">
        <label className="relative"><span className="sr-only">Buscar usuario</span><Icon name="search" size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" /><Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Buscar por nombre o correo institucional…" className="pl-9" /></label>
        <label><span className="sr-only">Rol</span><Select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as Role | 'todos')}><option value="todos">Rol: todos</option>{assignable.map((r) => <option key={r} value={r}>{roleLabels[r]}</option>)}</Select></label>
      </Card>

      <Card padded={false} className="p-2 sm:p-4">
        <QueryBoundary query={query}>
          {() => rows.length === 0 ? <EmptyState icon="users" title="No se encontró ningún usuario" description="Verifica el nombre o el correo institucional." /> : (
            <DataTable
              caption="Usuarios"
              rows={rows}
              rowKey={(u) => u.id}
              columns={[
                { header: 'Usuario', cell: (u) => <div className="flex items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-800">{initials(u.name)}</span><div><p className="font-semibold">{u.name}{u.id === me?.id && <span className="ml-2 rounded bg-violet-soft px-1.5 py-0.5 text-[10px] font-bold text-violet">Tu cuenta</span>}</p><p className="font-mono text-xs text-ink-soft">{u.email}</p></div></div> },
                { header: 'Rol', cell: (u) => roleLabels[u.role] },
                { header: 'Estado', cell: (u) => <StatusBadge status={u.active ? 'Activo' : 'Inactivo'} /> },
                {
                  header: 'Acciones',
                  hideLabelOnMobile: true,
                  cell: (u) => (
                    <div className="flex flex-wrap gap-1.5">
                      <Button size="sm" variant="soft" icon="user-cog" onClick={() => open(u)}>Gestionar rol</Button>
                      <Button size="sm" variant="ghost" disabled={u.id === me?.id} onClick={() => toggle.mutate(u)}>{u.active ? 'Desactivar' : 'Activar'}</Button>
                    </div>
                  ),
                },
              ]}
            />
          )}
        </QueryBoundary>
      </Card>

      <Modal open={!!selected} title="Gestionar rol" description={selected ? `${selected.name} · ${selected.email}` : undefined} onClose={() => setSelected(null)} footer={<>
        <Button variant="dangerSoft" disabled={selected?.role === 'estudiante' || selected?.id === me?.id} loading={setRoleMut.isPending} onClick={() => selected && setRoleMut.mutate({ id: selected.id, role: 'estudiante' })}>Retirar rol</Button>
        <Button icon="check" disabled={role === selected?.role || selected?.id === me?.id} loading={setRoleMut.isPending} onClick={() => selected && setRoleMut.mutate({ id: selected.id, role })}>Asignar rol</Button>
      </>}>
        {selected?.id === me?.id && <p className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">No puedes modificar tu propio rol.</p>}
        <div role="radiogroup" aria-label="Roles del sistema" className="space-y-2">
          {assignable.map((r) => (
            <label key={r} className={cn('flex cursor-pointer gap-3 rounded-xl border p-3', role === r ? 'border-brand-600 bg-brand-50' : 'border-line')}>
              <input type="radio" name="role" checked={role === r} onChange={() => setRole(r)} className="mt-1 accent-brand-700" />
              <span><span className="block font-bold">{roleLabels[r]}</span><span className="text-xs text-ink-soft">{roleHelp[r]}</span></span>
            </label>
          ))}
        </div>
        <p className="mt-3 text-xs text-ink-soft">“Retirar rol” devuelve al usuario al rol base de Estudiante.</p>
      </Modal>
    </>
  )
}
