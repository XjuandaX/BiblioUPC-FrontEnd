import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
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

const readStoredRole = (): Role | null => {
  try {
    return localStorage.getItem(STORAGE_KEY) as Role | null
  } catch {
    return null
  }
}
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

  useEffect(() => {
    const stored = readStoredRole()
    if (!stored || stored === 'visitante') return setLoading(false)
    services.auth.signInDemo(stored).then((u) => {
      setUser(u)
      setLoading(false)
    })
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
