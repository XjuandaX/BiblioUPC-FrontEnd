import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { Area, Role, User } from '@/types'
import { services } from '@/services'
import { canSee } from '@/config/navigation'
import { hasArea } from '@/config/roles'

interface AuthState {
  user: User | null
  role: Role
  loading: boolean
  signIn: (email: string, password: string) => Promise<User>
  signOut: () => Promise<void>
  setUser: (u: User) => void
  can: (roles?: Role[]) => boolean
  /** ¿Puede gestionar esta área? (administrador siempre; facilitador solo si se le asignó). */
  canArea: (area: Area) => boolean
}

const Ctx = createContext<AuthState | null>(null)
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const qc = useQueryClient()
  const lastUserId = useRef<string | null | undefined>(undefined)

  const signIn = useCallback(async (email: string, password: string) => {
    const u = await services.auth.signIn(email, password)
    setUser(u)
    return u
  }, [])

  const signOut = useCallback(async () => {
    await services.auth.signOut()
    setUser(null)
  }, [])

  useEffect(() => {
    services.auth
      .restoreSession()
      .then(setUser)
      .finally(() => setLoading(false))
  }, [])

  // Al cerrar sesión o cambiar de cuenta se descarta la caché: nadie ve datos de la cuenta anterior.
  useEffect(() => {
    if (loading) return
    const id = user?.id ?? null
    if (lastUserId.current !== undefined && lastUserId.current !== id) {
      void qc.cancelQueries()
      qc.clear()
    }
    lastUserId.current = id
  }, [user?.id, loading, qc])

  // El token venció y no se pudo renovar: se cierra la sesión.
  useEffect(() => {
    const expired = () => setUser(null)
    window.addEventListener('auth:expired', expired)
    return () => window.removeEventListener('auth:expired', expired)
  }, [])

  const value = useMemo<AuthState>(() => {
    const role = user?.role ?? 'visitante'
    return { user, role, loading, signIn, signOut, setUser, can: (roles) => canSee({ roles }, user), canArea: (area) => hasArea(user, area) }
  }, [user, loading, signIn, signOut])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}
