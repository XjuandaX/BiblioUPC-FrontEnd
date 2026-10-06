import { Navigate, Outlet, useLocation } from 'react-router-dom'
import type { Role } from '@/types'
import { useAuth } from '@/context/AuthContext'
import { EmptyState, LoadingState } from '@/components/ui/States'
import { Button } from '@/components/ui/Button'

/** Exige sesión y, opcionalmente, uno de los roles indicados. */
export function ProtectedRoute({ roles }: { roles?: Role[] }) {
  const { user, role, loading } = useAuth()
  const location = useLocation()

  if (loading) return <LoadingState label="Verificando sesión…" />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  if (roles && !roles.includes(role)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <EmptyState
          icon="lock"
          title="No tienes permiso para ver esta sección"
          description="Tu rol actual no incluye esta funcionalidad. Si crees que es un error, contacta al administrador."
          action={<Button to="/">Volver al inicio</Button>}
        />
      </div>
    )
  }
  return <Outlet />
}
