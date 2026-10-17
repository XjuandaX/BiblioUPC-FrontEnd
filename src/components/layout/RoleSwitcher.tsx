import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { allRoles, homeByRole, roleLabels } from '@/config/roles'
import type { Role } from '@/types'
import { Icon } from '@/components/ui/Icon'
import { apiMode } from '@/config/env'

/** Solo para la demostración: cambia el rol del usuario mock. Se elimina con la autenticación real. */
export function RoleSwitcher({ className }: { className?: string }) {
  const { role, signInAs } = useAuth()
  const navigate = useNavigate()
  // Con el backend conectado el rol lo define la cuenta, no este selector.
  if (apiMode) return null

  const change = async (next: Role) => {
    await signInAs(next)
    navigate(homeByRole[next])
  }

  return (
    <label className={className}>
      <span className="sr-only">Rol de demostración</span>
      <span className="flex items-center gap-1.5 rounded-xl border border-dashed border-amber-400 bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-800">
        <Icon name="user-cog" size={14} />
        Demo:
        <select value={role} onChange={(e) => change(e.target.value as Role)} className="bg-transparent font-bold focus:outline-none">
          {allRoles.map((r) => (
            <option key={r} value={r}>{roleLabels[r]}</option>
          ))}
        </select>
      </span>
    </label>
  )
}
