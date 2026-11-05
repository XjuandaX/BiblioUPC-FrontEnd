import { useMemo, useState } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import type { Area, RegistrationRequest, Role, User } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, DashboardCard } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { DataTable } from '@/components/ui/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, LoadingState, QueryBoundary } from '@/components/ui/States'
import { Segmented } from '@/components/ui/Segmented'
import { Pagination, usePagination } from '@/components/ui/Pagination'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Modal } from '@/components/ui/Modal'
import { Input, Select } from '@/components/ui/FormField'
import { useAuth } from '@/context/AuthContext'
import { allRoles, areaLabels, assignableAreas, roleLabels } from '@/config/roles'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { services } from '@/services'
import { cn, initials } from '@/utils/misc'
import { fmtDateTime } from '@/utils/dates'

const assignable = allRoles.filter((r) => r !== 'visitante')
const roleHelp: Record<string, string> = {
  estudiante: 'Acceso básico: solicitar servicios, reservar espacios y consultar sus solicitudes.',
  facilitador: 'Gestiona únicamente las áreas que le asignes (asesorías, capacitaciones, espacios o tablets).',
  administrador: 'Acceso total: contenidos, usuarios y permisos, configuración, estadísticas y todas las áreas.',
}

/** RF07: asignar o retirar roles y atender las solicitudes de cuenta. La verificación real de permisos la hace el backend. */
export default function UsersAdminPage() {
  const [tab, setTab] = useState<'usuarios' | 'solicitudes'>('usuarios')
  const requests = useQuery({ queryKey: [...qk.users, 'registrations'], queryFn: () => services.users.listRegistrationRequests(), retry: false })
  const pending = requests.data?.filter((r) => r.status === 'Pendiente').length

  return (
    <>
      <PageHeader title="Usuarios y permisos" description="Administra los roles de los usuarios, asigna a cada facilitador sus áreas y atiende las solicitudes de cuenta de docentes y administrativos." />
      <Segmented
        label="Sección"
        value={tab}
        onChange={setTab}
        className="mb-5"
        options={[{ value: 'usuarios', label: 'Usuarios' }, { value: 'solicitudes', label: 'Solicitudes de cuenta', count: pending }]}
      />
      {tab === 'usuarios' ? <UsersSection /> : <RegistrationSection query={requests} />}
    </>
  )
}

/** Listado de usuarios (paginado de 10) y asignación de roles. */
function UsersSection() {
  const { user: me } = useAuth()
  const [text, setText] = useState('')
  const [roleFilter, setRoleFilter] = useState<Role | 'todos'>('todos')
  const [selected, setSelected] = useState<User | null>(null)
  const [role, setRole] = useState<Role>('estudiante')
  const [areas, setAreas] = useState<Area[]>([])

  const query = useQuery({ queryKey: qk.users, queryFn: () => services.users.list() })
  const setRoleMut = useAction((v: { id: string; role: Role; areas?: Area[] }) => services.users.setRole(v.id, v.role, v.areas), { success: 'Rol actualizado.', invalidate: ['users'], onSuccess: () => setSelected(null) })

  const rows = useMemo(
    () => (query.data ?? []).filter((u) => (roleFilter === 'todos' || u.role === roleFilter) && (!text || `${u.name} ${u.email}`.toLowerCase().includes(text.toLowerCase()))),
    [query.data, text, roleFilter],
  )
  const all = query.data ?? []
  const pg = usePagination(rows, `${text}|${roleFilter}`)
  const open = (u: User) => { setSelected(u); setRole(u.role); setAreas(u.areas.filter((a) => assignableAreas.includes(a))) }

  return (
    <>
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <DashboardCard label="Usuarios registrados" value={all.length} icon="users" tone="brand" />
        <DashboardCard label="Personal de gestión" value={all.filter((u) => ['facilitador', 'administrador'].includes(u.role)).length} icon="shield-check" tone="violet" hint="Facilitadores y administradores" />
        <DashboardCard label="Facilitadores" value={all.filter((u) => u.role === 'facilitador').length} icon="headset" tone="cyan" />
      </div>

      <Card className="mb-4 grid gap-3 sm:grid-cols-2">
        <label className="relative"><span className="sr-only">Buscar usuario</span><Icon name="search" size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" /><Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Buscar por nombre o correo institucional…" className="pl-9" /></label>
        <label><span className="sr-only">Rol</span><Select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as Role | 'todos')}><option value="todos">Rol: todos</option>{assignable.map((r) => <option key={r} value={r}>{roleLabels[r]}</option>)}</Select></label>
      </Card>

      <Card padded={false} className="p-2 sm:p-4">
        <QueryBoundary query={query}>
          {() => rows.length === 0 ? <EmptyState icon="users" title="No se encontró ningún usuario" description="Verifica el nombre o el correo institucional." /> : (<>
            <DataTable
              caption="Usuarios"
              rows={pg.slice}
              rowKey={(u) => u.id}
              columns={[
                { header: 'Usuario', cell: (u) => <div className="flex items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-800">{initials(u.name)}</span><div><p className="font-semibold">{u.name}{u.id === me?.id && <span className="ml-2 rounded bg-violet-soft px-1.5 py-0.5 text-[10px] font-bold text-violet">Tu cuenta</span>}</p><p className="font-mono text-xs text-ink-soft">{u.email}</p></div></div> },
                { header: 'Rol', cell: (u) => roleLabels[u.role] },
                { header: 'Áreas', cell: (u) => u.role === 'administrador' ? <span className="text-xs text-ink-soft">Todas</span> : u.areas.length ? <span className="flex flex-wrap gap-1">{u.areas.map((x) => <span key={x} className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-800">{areaLabels[x]}</span>)}</span> : <span className="text-xs text-ink-soft">—</span> },
                { header: 'Estado', cell: (u) => <StatusBadge status={u.active ? 'Activo' : 'Inactivo'} /> },
                {
                  header: 'Acciones',
                  hideLabelOnMobile: true,
                  cell: (u) => (
                    <Button size="sm" variant="soft" icon="user-cog" onClick={() => open(u)}>Gestionar rol</Button>
                  ),
                },
              ]}
            />
            <Pagination page={pg.page} pages={pg.pages} total={pg.total} onChange={pg.setPage} />
          </>)}
        </QueryBoundary>
      </Card>

      <Modal open={!!selected} title="Gestionar rol" description={selected ? `${selected.name} · ${selected.email}` : undefined} onClose={() => setSelected(null)} footer={<>
        <Button variant="dangerSoft" disabled={selected?.role === 'estudiante' || selected?.id === me?.id} loading={setRoleMut.isPending} onClick={() => selected && setRoleMut.mutate({ id: selected.id, role: 'estudiante' })}>Retirar rol</Button>
        <Button icon="check" disabled={(role === selected?.role && (role !== 'facilitador' || areas.slice().sort().join() === selected?.areas.slice().sort().join())) || selected?.id === me?.id} loading={setRoleMut.isPending} onClick={() => selected && setRoleMut.mutate({ id: selected.id, role, areas })}>Asignar rol</Button>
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
        {role === 'facilitador' && (
          <fieldset className="mt-4 rounded-xl border border-line p-3">
            <legend className="px-1 text-sm font-bold">Áreas que puede gestionar</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {assignableAreas.map((x) => (
                <label key={x} className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-brand-700" checked={areas.includes(x)} onChange={(e) => setAreas(e.target.checked ? [...areas, x] : areas.filter((y) => y !== x))} />{areaLabels[x]}</label>
              ))}
            </div>
          </fieldset>
        )}
        <p className="mt-3 text-xs text-ink-soft">“Retirar rol” devuelve al usuario al rol base de Estudiante.</p>
      </Modal>
    </>
  )
}

type TypeFilter = 'Todas' | RegistrationRequest['userType']

/** Solicitudes de cuenta de docentes y administrativos: el administrador las acepta o las rechaza. */
function RegistrationSection({ query }: { query: UseQueryResult<RegistrationRequest[]> }) {
  const [type, setType] = useState<TypeFilter>('Todas')
  const [onlyPending, setOnlyPending] = useState(true)
  const [rejecting, setRejecting] = useState<RegistrationRequest | null>(null)
  const decide = useAction((v: { id: string; approve: boolean; reason?: string }) => services.users.decideRegistration(v.id, v.approve, v.reason), {
    success: 'Solicitud atendida.',
    invalidate: ['users'],
    onSuccess: () => setRejecting(null),
  })
  const all = query.data ?? []
  const matches = (r: RegistrationRequest, t: TypeFilter) => (t === 'Todas' || r.userType === t) && (!onlyPending || r.status === 'Pendiente')
  const rows = all.filter((r) => matches(r, type))
  const pg = usePagination(rows, `${type}|${onlyPending}`)

  if (query.isPending) return <Card><LoadingState /></Card>
  if (query.isError) {
    return (
      <Card>
        <EmptyState icon="info" title="Solicitudes de cuenta no disponibles" description={query.error instanceof Error ? query.error.message : 'No pudimos cargar las solicitudes.'} action={<Button variant="soft" icon="refresh" onClick={() => query.refetch()}>Reintentar</Button>} />
      </Card>
    )
  }

  return (
    <Card padded={false} className="p-2 sm:p-4">
      <div className="mb-4 flex flex-wrap items-center justify-center gap-3 pt-2">
        <Segmented
          label="Filtrar por tipo de usuario"
          value={type}
          onChange={setType}
          options={(['Todas', 'Docente', 'Administrativo'] as const).map((t) => ({ value: t, label: t === 'Todas' ? 'Todas' : `${t}s`, count: all.filter((r) => matches(r, t)).length }))}
        />
        <label className="flex items-center gap-2 text-sm font-semibold text-ink-soft"><input type="checkbox" className="size-4 accent-brand-700" checked={onlyPending} onChange={(e) => setOnlyPending(e.target.checked)} />Solo pendientes</label>
      </div>
      {!rows.length ? (
        <EmptyState icon="users" title="No hay solicitudes" description={onlyPending ? 'No hay solicitudes pendientes con ese filtro.' : 'No hay solicitudes con ese filtro.'} />
      ) : (
        <>
          <DataTable
            caption="Solicitudes de cuenta"
            rows={pg.slice}
            rowKey={(r) => r.id}
            columns={[
              { header: 'Solicitante', cell: (r) => <><p className="font-semibold">{r.name}</p><p className="font-mono text-xs text-ink-soft">{r.email}</p></> },
              { header: 'Tipo', cell: (r) => r.userType },
              { header: 'Teléfono', cell: (r) => r.phone },
              { header: 'Fecha', cell: (r) => fmtDateTime(r.createdAt) },
              { header: 'Estado', cell: (r) => <><StatusBadge status={r.status} />{r.reason && <p className="mt-1 text-xs text-ink-soft">{r.reason}</p>}</> },
              {
                header: 'Acciones',
                hideLabelOnMobile: true,
                cell: (r) => r.status === 'Pendiente' ? (
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" icon="check" loading={decide.isPending && decide.variables?.id === r.id && decide.variables.approve} onClick={() => decide.mutate({ id: r.id, approve: true })}>Aceptar</Button>
                    <Button size="sm" variant="dangerSoft" icon="x" onClick={() => setRejecting(r)}>Rechazar</Button>
                  </div>
                ) : <span className="text-xs text-ink-soft">—</span>,
              },
            ]}
          />
          <Pagination page={pg.page} pages={pg.pages} total={pg.total} onChange={pg.setPage} />
        </>
      )}
      <p className="mt-3 px-2 text-xs text-ink-soft">Al aceptar, la persona podrá ingresar con su correo institucional y la contraseña que eligió al registrarse. Los estudiantes no pasan por aquí: su cuenta queda activa al registrarse.</p>
      <ConfirmDialog
        open={!!rejecting}
        title="Rechazar solicitud de cuenta"
        message={rejecting ? `${rejecting.name} (${rejecting.email}) no podrá ingresar a BiblioUPC.` : undefined}
        reasonLabel="Motivo del rechazo"
        confirmLabel="Rechazar"
        tone="danger"
        loading={decide.isPending}
        onCancel={() => setRejecting(null)}
        onConfirm={(reason) => rejecting && decide.mutate({ id: rejecting.id, approve: false, reason })}
      />
    </Card>
  )
}
