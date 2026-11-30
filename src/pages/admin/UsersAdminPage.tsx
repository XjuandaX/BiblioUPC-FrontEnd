import { useMemo, useState } from 'react'
import type { ExtraPermission, User } from '@/types'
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
import { assignablePositions, extraPermissionOptions, legacyRolesOf, positionLabels, positionOf, staffPositions, type StaffPosition } from '@/config/roles'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { useServerPage } from '@/hooks/useServerPage'
import { services } from '@/services'
import { cn, initials } from '@/utils/misc'
import { fmtDateTime } from '@/utils/dates'

/**
 * RF07: asignar o retirar roles y activar o desactivar cuentas. La verificación real de permisos la hace el backend.
 * Las cuentas de la comunidad ya no se aprueban: el registro con el correo institucional las deja activas y sin rol.
 */
export default function UsersAdminPage() {
  return (
    <>
      <PageHeader title="Usuarios y permisos" description="Asigna el rol de Facilitador o de Gestor de espacios a tus trabajadores. La comunidad se registra sola con su correo institucional y no necesita rol." />
      <UsersSection />
    </>
  )
}

/**
 * Permisos adicionales de una persona del personal (novedades, fotos de Inicio y parámetros). Se suman a los de su rol
 * y dejan de valer si se queda sin rol.
 */
function ExtraPermissionsModal({ user, onClose }: { user: User | null; onClose: () => void }) {
  const current = useQuery({ queryKey: [...qk.users, 'extra', user?.id], queryFn: () => services.users.getExtraPermissions(user!.id), enabled: !!user })
  const [picked, setPicked] = useState<ExtraPermission[] | null>(null)
  const value = picked ?? current.data ?? []
  const close = () => { setPicked(null); onClose() }
  const save = useAction((v: { id: string; permissions: ExtraPermission[] }) => services.users.setExtraPermissions(v.id, v.permissions), {
    success: 'Permisos adicionales actualizados.',
    invalidate: ['users'],
    onSuccess: close,
  })
  const toggle = (code: ExtraPermission) => setPicked(value.includes(code) ? value.filter((c) => c !== code) : [...value, code])
  return (
    <Modal open={!!user} title="Permisos adicionales" description={user ? `${user.name} · ${user.email}` : undefined} onClose={close} footer={<>
      <Button variant="ghost" onClick={close}>Cancelar</Button>
      <Button icon="check" disabled={!picked} loading={save.isPending} onClick={() => user && picked && save.mutate({ id: user.id, permissions: picked })}>Guardar permisos</Button>
    </>}>
      <p className="mb-3 text-sm text-ink-soft">Se suman a los de su rol. Si la persona se queda sin rol, dejan de valer.</p>
      {current.isLoading ? <LoadingState /> : (
        <div className="space-y-2">
          {extraPermissionOptions.map((o) => (
            <label key={o.code} className={cn('flex cursor-pointer gap-3 rounded-xl border p-3', value.includes(o.code) ? 'border-brand-600 bg-brand-50' : 'border-line')}>
              <input type="checkbox" checked={value.includes(o.code)} onChange={() => toggle(o.code)} className="mt-1 size-4 accent-brand-700" />
              <span><span className="block font-bold">{o.label}</span><span className="text-xs text-ink-soft">{o.help}</span></span>
            </label>
          ))}
        </div>
      )}
    </Modal>
  )
}

/**
 * Listado de usuarios (de a 10), cambio de rol de los trabajadores y activación de cuentas (HU-07).
 * El servidor pagina, busca y filtra por rol (`?role=<code>`). «Sin rol» no es un rol del backend: ese filtro
 * y las tarjetas de conteo usan la lista completa.
 */
function UsersSection() {
  const { user: me } = useAuth()
  const [text, setText] = useState('')
  const [roleFilter, setRoleFilter] = useState<StaffPosition | 'todos'>('todos')
  const [selected, setSelected] = useState<User | null>(null)
  const [position, setPosition] = useState<StaffPosition>('ninguno')
  const [toToggle, setToToggle] = useState<User | null>(null)
  const [extraFor, setExtraFor] = useState<User | null>(null)

  const query = useQuery({ queryKey: qk.users, queryFn: () => services.users.list() })
  const byServer = roleFilter !== 'ninguno'
  const server = useServerPage('users', (q) => services.users.listPage({ ...q, role: roleFilter === 'todos' || roleFilter === 'ninguno' ? undefined : roleFilter }), text, { enabled: byServer, filter: roleFilter })
  const setActive = useAction((u: User) => services.users.setActive(u.id, !u.active), {
    success: (u) => (u.active ? 'Cuenta activada.' : 'Cuenta desactivada.'),
    invalidate: ['users'],
    onSuccess: () => setToToggle(null),
    onError: () => setToToggle(null),
  })
  const setRoleMut = useAction((v: { id: string; position: StaffPosition }) => {
    const p = assignablePositions.find((x) => x.id === v.position)!
    return services.users.setRole(v.id, p.role, p.areas)
  }, { success: 'Rol actualizado.', invalidate: ['users'], onSuccess: () => setSelected(null) })

  const withoutRole = useMemo(
    () => (query.data ?? []).filter((u) => positionOf(u) === 'ninguno' && (!text || `${u.name} ${u.email}`.toLowerCase().includes(text.toLowerCase()))),
    [query.data, text],
  )
  const local = usePagination(withoutRole, `${text}|${roleFilter}`)
  const all = query.data ?? []
  const pg = byServer ? server : { ...local, rows: local.slice }
  const open = (u: User) => { setSelected(u); setPosition(positionOf(u)) }
  const current = selected ? positionOf(selected) : 'ninguno'
  const legacy = selected ? legacyRolesOf(selected) : []
  const isMe = selected?.id === me?.id
  const isAdmin = current === 'administrador'

  return (
    <>
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 max-sm:[&>*:last-child:nth-child(odd)]:col-span-2">
        <DashboardCard label="Usuarios registrados" value={all.length} icon="users" tone="brand" />
        <DashboardCard label="Facilitadores" value={all.filter((u) => positionOf(u) === 'facilitador').length} icon="headset" tone="asesorias" hint="Asesorías y capacitaciones" />
        <DashboardCard label="Gestores de espacios" value={all.filter((u) => positionOf(u) === 'gestor_espacios').length} icon="door-open" tone="espacios" hint="Catálogo, reservas y bloqueos" />
      </div>

      <Card className="mb-4 grid gap-3 sm:grid-cols-2">
        <label className="relative"><span className="sr-only">Buscar usuario</span><Icon name="search" size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" /><Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Buscar por nombre, correo o identificación…" className="pl-9" /></label>
        <label><span className="sr-only">Rol</span><Select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as StaffPosition | 'todos')}><option value="todos">Rol: todos</option>{staffPositions.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</Select></label>
      </Card>

      <Card padded={false} className="p-2 sm:p-4">
        <QueryBoundary<unknown> query={byServer ? server.query : query}>
          {() => pg.rows.length === 0 ? <EmptyState icon="users" title="No se encontró ningún usuario" description="Verifica el nombre, el correo o la identificación." /> : (<>
            <DataTable
              caption="Usuarios"
              rows={pg.rows}
              rowKey={(u) => u.id}
              columns={[
                { header: 'Usuario', cell: (u) => <div className="flex items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-800">{initials(u.name)}</span><div><p className="font-semibold">{u.name}{u.id === me?.id && <span className="ml-2 rounded bg-capacitaciones-soft px-1.5 py-0.5 text-[10px] font-bold text-capacitaciones">Tu cuenta</span>}</p><p className="font-mono text-xs text-ink-soft">{u.email}</p></div></div> },
                { header: 'Tipo', cell: (u) => <span className="text-sm">{u.userType || '—'}</span> },
                { header: 'Rol', cell: (u) => <span className="flex flex-wrap gap-1">{positionLabels(u).map((x) => <span key={x} className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', positionOf(u) === 'ninguno' ? 'bg-tint text-ink-soft' : 'bg-brand-50 text-brand-800')}>{x}</span>)}</span> },
                { header: 'Estado', cell: (u) => <StatusBadge status={u.active ? 'Activo' : 'Inactivo'} /> },
                {
                  header: 'Acciones',
                  hideLabelOnMobile: true,
                  cell: (u) => (
                    <div className="flex flex-wrap gap-1.5">
                      {positionOf(u) !== 'administrador' && <Button size="sm" variant="soft" icon="user-cog" onClick={() => open(u)}>Cambiar rol</Button>}
                      {/* Solo a quien tiene un rol del personal: el backend no da permisos adicionales sin rol. */}
                      {(positionOf(u) === 'facilitador' || positionOf(u) === 'gestor_espacios') && <Button size="sm" variant="ghost" icon="key" onClick={() => setExtraFor(u)}>Permisos</Button>}
                      {u.id !== me?.id && <Button size="sm" variant={u.active ? 'dangerSoft' : 'ghost'} onClick={() => setToToggle(u)}>{u.active ? 'Desactivar' : 'Activar'}</Button>}
                    </div>
                  ),
                },
              ]}
            />
            <Pagination page={pg.page} pages={pg.pages} total={pg.total} onChange={pg.setPage} />
          </>)}
        </QueryBoundary>
      </Card>

      <Modal open={!!selected} title="Cambiar rol" description={selected ? `${selected.name} · ${selected.email}` : undefined} onClose={() => setSelected(null)} footer={<>
        <Button variant="ghost" onClick={() => setSelected(null)}>Cancelar</Button>
        <Button icon="check" disabled={(position === current && !legacy.length) || isMe || isAdmin} loading={setRoleMut.isPending} onClick={() => selected && setRoleMut.mutate({ id: selected.id, position })}>Guardar rol</Button>
      </>}>
        {isMe && <p className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">No puedes modificar tu propio rol.</p>}
        {legacy.length > 0 && <p className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Este usuario tiene un rol anterior ({legacy.join(', ')}) que ya no existe. Al guardar se reemplaza por el rol elegido.</p>}
        <div role="radiogroup" aria-label="Rol del trabajador" className="space-y-2">
          {assignablePositions.map((p) => (
            <label key={p.id} className={cn('flex cursor-pointer gap-3 rounded-xl border p-3', position === p.id ? 'border-brand-600 bg-brand-50' : 'border-line', isMe && 'cursor-not-allowed opacity-60')}>
              <input type="radio" name="position" disabled={isMe} checked={position === p.id} onChange={() => setPosition(p.id)} className="mt-1 accent-brand-700" />
              <span><span className="block font-bold">{p.label}</span><span className="text-xs text-ink-soft">{p.help}</span></span>
            </label>
          ))}
        </div>
        <p className="mt-3 text-xs text-ink-soft">El préstamo de tablets, la configuración y las estadísticas son del administrador de la biblioteca, que es una sola persona y no se asigna desde aquí.</p>
      </Modal>

      <ExtraPermissionsModal user={extraFor} onClose={() => setExtraFor(null)} />

      <ConfirmDialog
        open={!!toToggle}
        title={toToggle?.active ? 'Desactivar cuenta' : 'Activar cuenta'}
        message={toToggle ? (toToggle.active
          ? `${toToggle.name} no podrá iniciar sesión y su sesión actual se cerrará. Conserva sus solicitudes y sus roles; sus reservas, préstamos o citas pendientes no se cancelan.`
          : `${toToggle.name} podrá volver a iniciar sesión, con los mismos roles y solicitudes que tenía.`) : undefined}
        confirmLabel={toToggle?.active ? 'Desactivar' : 'Activar'}
        tone={toToggle?.active ? 'danger' : 'primary'}
        loading={setActive.isPending}
        onCancel={() => setToToggle(null)}
        onConfirm={() => toToggle && setActive.mutate(toToggle)}
      />
    </>
  )
}
