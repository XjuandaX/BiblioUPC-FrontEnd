import { useMemo, useState } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import type { RegistrationRequest, User } from '@/types'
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
import { assignablePositions, legacyRolesOf, positionLabels, positionOf, staffPositions, type StaffPosition } from '@/config/roles'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { useServerPage } from '@/hooks/useServerPage'
import { services } from '@/services'
import { cn, initials } from '@/utils/misc'
import { fmtDateTime } from '@/utils/dates'

/** RF07: asignar o retirar roles y atender las solicitudes de cuenta. La verificación real de permisos la hace el backend. */
export default function UsersAdminPage() {
  const [tab, setTab] = useState<'usuarios' | 'solicitudes'>('usuarios')
  const requests = useQuery({ queryKey: [...qk.users, 'registrations'], queryFn: () => services.users.listRegistrationRequests(), retry: false })
  const pending = requests.data?.filter((r) => r.status === 'Pendiente').length

  return (
    <>
      <PageHeader title="Usuarios y permisos" description="Asigna el rol de Facilitador o de Gestor de espacios a tus trabajadores y atiende las solicitudes de cuenta. La comunidad no necesita rol." />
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
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <DashboardCard label="Usuarios registrados" value={all.length} icon="users" tone="brand" />
        <DashboardCard label="Facilitadores" value={all.filter((u) => positionOf(u) === 'facilitador').length} icon="headset" tone="cyan" hint="Asesorías y capacitaciones" />
        <DashboardCard label="Gestores de espacios" value={all.filter((u) => positionOf(u) === 'gestor_espacios').length} icon="door-open" tone="lime" hint="Catálogo, reservas y bloqueos" />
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
                { header: 'Usuario', cell: (u) => <div className="flex items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-800">{initials(u.name)}</span><div><p className="font-semibold">{u.name}{u.id === me?.id && <span className="ml-2 rounded bg-violet-soft px-1.5 py-0.5 text-[10px] font-bold text-violet">Tu cuenta</span>}</p><p className="font-mono text-xs text-ink-soft">{u.email}</p></div></div> },
                { header: 'Tipo', cell: (u) => <span className="text-sm">{u.userType || '—'}</span> },
                { header: 'Rol', cell: (u) => <span className="flex flex-wrap gap-1">{positionLabels(u).map((x) => <span key={x} className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', positionOf(u) === 'ninguno' ? 'bg-tint text-ink-soft' : 'bg-brand-50 text-brand-800')}>{x}</span>)}</span> },
                { header: 'Estado', cell: (u) => <StatusBadge status={u.active ? 'Activo' : 'Inactivo'} /> },
                {
                  header: 'Acciones',
                  hideLabelOnMobile: true,
                  cell: (u) => (
                    <div className="flex flex-wrap gap-1.5">
                      {positionOf(u) !== 'administrador' && <Button size="sm" variant="soft" icon="user-cog" onClick={() => open(u)}>Cambiar rol</Button>}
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

type TypeFilter = 'Todas' | RegistrationRequest['userType']

/** Solicitudes de cuenta (estudiantes con su carné, docentes y administrativos): el administrador las acepta o las rechaza. */
function RegistrationSection({ query }: { query: UseQueryResult<RegistrationRequest[]> }) {
  const [type, setType] = useState<TypeFilter>('Todas')
  const [onlyPending, setOnlyPending] = useState(true)
  const [rejecting, setRejecting] = useState<RegistrationRequest | null>(null)
  const [viewing, setViewing] = useState<RegistrationRequest | null>(null)
  const decide = useAction((v: { id: string; approve: boolean; reason?: string }) => services.users.decideRegistration(v.id, v.approve, v.reason), {
    success: 'Solicitud atendida.',
    invalidate: ['users'],
    onSuccess: () => { setRejecting(null); setViewing(null) },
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
          options={(['Todas', 'Estudiante', 'Docente', 'Administrativo'] as const).map((t) => ({ value: t, label: t === 'Todas' ? 'Todas' : `${t}s`, count: all.filter((r) => matches(r, t)).length }))}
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
            onRowClick={setViewing}
            columns={[
              { header: 'Solicitante', cell: (r) => <><p className="font-semibold">{r.name}</p><p className="font-mono text-xs text-ink-soft">{r.email}</p></> },
              { header: 'Tipo', cell: (r) => <><p>{r.userType}</p>{r.program && <p className="text-xs text-ink-soft">{r.program}{r.semester ? ` · ${r.semester}.º sem.` : ''}</p>}{r.userType === 'Estudiante' && <p className={cn('text-[11px] font-semibold', r.studentCard ? 'text-brand-700' : 'text-amber-700')}>{r.studentCard ? 'Carné adjunto' : 'Sin carné'}</p>}</> },
              { header: 'Teléfono', cell: (r) => r.phone },
              { header: 'Fecha', cell: (r) => fmtDateTime(r.createdAt) },
              { header: 'Estado', cell: (r) => <><StatusBadge status={r.status} />{r.reason && <p className="mt-1 text-xs text-ink-soft">{r.reason}</p>}</> },
              {
                header: 'Acciones',
                hideLabelOnMobile: true,
                cell: (r) => (
                  <div className="flex flex-wrap gap-2" onClick={(e) => e.stopPropagation()}>
                    <Button size="sm" variant="ghost" icon="eye" onClick={() => setViewing(r)}>Ver</Button>
                    {r.status === 'Pendiente' && <Button size="sm" icon="check" loading={decide.isPending && decide.variables?.id === r.id && decide.variables.approve} onClick={() => decide.mutate({ id: r.id, approve: true })}>Aceptar</Button>}
                    {r.status === 'Pendiente' && <Button size="sm" variant="dangerSoft" icon="x" onClick={() => setRejecting(r)}>Rechazar</Button>}
                  </div>
                ),
              },
            ]}
          />
          <Pagination page={pg.page} pages={pg.pages} total={pg.total} onChange={pg.setPage} />
        </>
      )}
      <p className="mt-3 px-2 text-xs text-ink-soft">Al aceptar, la persona podrá ingresar con su correo institucional y la contraseña que eligió al registrarse. En los estudiantes, verifica que el carné adjunto coincida con el nombre y el programa.</p>
      <Modal
        open={!!viewing}
        size="lg"
        title="Solicitud de cuenta"
        description={viewing ? `${viewing.name} · ${viewing.email}` : undefined}
        onClose={() => setViewing(null)}
        footer={<>
          <Button variant="ghost" onClick={() => setViewing(null)}>Cerrar</Button>
          {viewing?.status === 'Pendiente' && <Button variant="dangerSoft" icon="x" onClick={() => { setRejecting(viewing); setViewing(null) }}>Rechazar</Button>}
          {viewing?.status === 'Pendiente' && <Button icon="check" disabled={viewing.userType === 'Estudiante' && !viewing.studentCard} loading={decide.isPending} onClick={() => decide.mutate({ id: viewing.id, approve: true })}>Aceptar</Button>}
        </>}
      >
        {viewing && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center gap-2"><StatusBadge status={viewing.status} /><span className="text-xs text-ink-soft">Enviada el {fmtDateTime(viewing.createdAt)}</span></div>
            <dl className="grid gap-3 sm:grid-cols-2">
              {([['Tipo de usuario', viewing.userType], ['Teléfono', viewing.phone], ...(viewing.userType === 'Estudiante' ? [['Facultad', viewing.faculty || '—'], ['Programa', viewing.program || '—'], ['Semestre', viewing.semester ? `${viewing.semester}.º semestre` : '—']] : [])] as [string, string][]).map(([k, v]) => (
                <div key={k} className="rounded-xl bg-tint p-3"><dt className="text-[11px] font-bold uppercase text-ink-soft">{k}</dt><dd className="font-semibold">{v}</dd></div>
              ))}
            </dl>
            {viewing.userType === 'Estudiante' && (
              <div>
                <p className="mb-1.5 text-[11px] font-bold uppercase text-ink-soft">Carné estudiantil</p>
                {viewing.studentCard ? (
                  <a href={viewing.studentCard} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-line bg-tint">
                    <img src={viewing.studentCard} alt={`Carné estudiantil de ${viewing.name}`} className="mx-auto max-h-72 object-contain" />
                  </a>
                ) : <p className="rounded-xl bg-amber-50 p-3 text-amber-900">La solicitud no trae la imagen del carné: no se puede aceptar hasta verificarlo.</p>}
              </div>
            )}
            {viewing.reason && <div className="rounded-xl bg-red-50 p-3"><p className="text-[11px] font-bold uppercase text-red-700">Motivo del rechazo</p><p className="text-red-900">{viewing.reason}</p></div>}
          </div>
        )}
      </Modal>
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
