import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'

/** Primer ingreso: si el perfil está incompleto, lleva a "Completa tu perfil" antes de usar Mi espacio (HU-06). */
export function ProfileGate() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  if (user && !user.profileComplete && pathname !== '/mi-espacio/completar-perfil') {
    return <Navigate to="/mi-espacio/completar-perfil" replace />
  }
  return <Outlet />
}
