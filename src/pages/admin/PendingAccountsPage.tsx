import { useState } from 'react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { DataTable } from '@/components/ui/DataTable'
import { Pagination } from '@/components/ui/Pagination'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { useAction } from '@/hooks/useData'
import { useServerPage } from '@/hooks/useServerPage'
import { services } from '@/services'
import type { User } from '@/types'

export default function PendingAccountsPage() {
  const [selected, setSelected] = useState<User | null>(null)
  const page = useServerPage('pendingAccounts', services.users.pendingPage, '')
  const approve = useAction(services.users.approve, {
    success: 'Cuenta validada. La persona ya puede iniciar sesión.',
    invalidate: ['users', 'pendingAccounts'],
    onSuccess: () => setSelected(null),
    onError: () => { setSelected(null); void page.query.refetch() },
  })
  return (
    <>
      <PageHeader title="Validar cuentas" description="Revisa los datos de docentes y administrativos antes de habilitar su acceso." />
      <Card>
        <QueryBoundary query={page.query}>
          {() => page.rows.length ? <>
            <DataTable rows={page.rows} rowKey={(u) => u.id} caption="Cuentas pendientes de validación" columns={[
              { header: 'Nombre', cell: (u) => u.name },
              { header: 'Correo institucional', cell: (u) => u.email },
              { header: 'Identificación', cell: (u) => u.institutionalId },
              { header: 'Tipo de cuenta', cell: (u) => u.userType },
              { header: 'Acción', cell: (u) => <Button size="sm" onClick={() => setSelected(u)}>Validar cuenta</Button> },
            ]} />
            <Pagination page={page.page} pages={page.pages} total={page.total} onChange={page.setPage} />
          </> : <EmptyState icon="users" title="No hay cuentas pendientes" description="Aquí aparecerán las nuevas solicitudes de docentes y administrativos." />}
        </QueryBoundary>
      </Card>
      <ConfirmDialog open={!!selected} title="Validar cuenta institucional" confirmLabel="Activar cuenta" tone="primary"
        message={selected ? `¿Confirmas que ${selected.email} pertenece a ${selected.name}? La persona podrá iniciar sesión.` : undefined}
        loading={approve.isPending} onCancel={() => setSelected(null)} onConfirm={() => selected && approve.mutate(selected.id)} />
    </>
  )
}
