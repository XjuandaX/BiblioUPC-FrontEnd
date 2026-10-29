import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { Area, Role, User } from '@/types'
import { services } from '@/services'
import { canSee } from '@/config/navigation'
import { hasArea } from '@/config/roles'

/**
 * Sesión DEMO: permite cambiar de rol para mostrar todos los paneles.
 * Cuando exista la autenticación institucional, solo cambia la implementación
 * de `services.auth` (y se retira el selector de rol); el resto de la app usa `useAuth()`.
 */
interface AuthState {
  user: User | null
  role: Role
  loading: boolean
  signIn: (email: string, password: string) => Promise<User>
  signInAs: (role: Role) => Promise<User | null>
  signOut: () => Promise<void>
  setUser: (u: User) => void
  can: (roles?: Role[]) => boolean
  /** ¿Puede gestionar esta área? (administrador siempre; facilitador solo si se le asignó). */
  canArea: (area: Area) => boolean
}

const Ctx = createContext<AuthState | null>(null)
const STORAGE_KEY = 'crai.demoRole'

const storeRole = (role: Role | null) => {
  try {
    role ? localStorage.setItem(STORAGE_KEY, role) : localStorage.removeItem(STORAGE_KEY)
  } catch {
    /* almacenamiento no disponible: la demo funciona igual */
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const qc = useQueryClient()
  const lastUserId = useRef<string | null | undefined>(undefined)

  const signInAs = useCallback(async (role: Role) => {
    if (role === 'visitante') {
      await services.auth.signOut()
      storeRole(null)
      setUser(null)
      return null
    }
    const u = await services.auth.signInDemo(role)
    setUser(u)
    storeRole(u ? role : null)
    return u
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    const u = await services.auth.signIn(email, password)
    setUser(u)
    storeRole(u.role)
    return u
  }, [])

  const signOut = useCallback(() => signInAs('visitante').then(() => undefined), [signInAs])

  // Al recargar: recupera la sesión guardada (token del backend, o el rol de la demostración).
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
    return { user, role, loading, signIn, signInAs, signOut, setUser, can: (roles) => canSee({ roles }, user), canArea: (area) => hasArea(user, area) }
  }, [user, loading, signIn, signInAs, signOut])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}
