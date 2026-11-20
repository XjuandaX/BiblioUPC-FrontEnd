import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/context/AuthContext'
import { canManageParameters } from '@/config/roles'
import { isHolidaySyncDue, syncHolidays } from '@/services/holidaySync'

/** Cada cuánto se revisa, con la pestaña abierta, si ya pasó un festivo (solo lee el almacenamiento local). */
const CHECK_EVERY_MS = 60 * 60 * 1000

/**
 * Mantiene los festivos del backend al día con Nager.Date (de hoy a un año) sin intervención: corre en
 * segundo plano cuando la sesión puede escribir festivos y la última sincronización ya venció (pasó un
 * festivo). No muestra nada; el estado y el botón manual están en Parámetros generales.
 */
export function HolidaySync() {
  const { user } = useAuth()
  const qc = useQueryClient()
  const allowed = canManageParameters(user)

  useEffect(() => {
    if (!allowed) return
    const check = () => {
      if (!isHolidaySyncDue()) return
      syncHolidays()
        .then((r) => {
          if (r.added.length) void qc.invalidateQueries({ queryKey: ['settings'] })
          if (r.failed.length) console.warn('Festivos que el backend no aceptó:', r.failed)
        })
        .catch((e: unknown) => console.warn('No se pudieron sincronizar los festivos:', e))
    }
    check()
    const timer = window.setInterval(check, CHECK_EVERY_MS)
    return () => window.clearInterval(timer)
  }, [allowed, user?.id, qc])

  return null
}
