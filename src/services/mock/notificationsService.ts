import type { INotificationsService } from '../contracts'
import { addDaysISO, fmt, fmtTime, today } from '@/utils/dates'
import { clone, delay } from '@/utils/misc'
import { db } from './db'
import { notify } from './notify'

/** Recordatorio previo (HU-27): reservas aprobadas de hoy a 2 días que aún no se han recordado. */
function generateReminders(userId: string) {
  const limit = addDaysISO(today(), 2)
  for (const r of db.reservations.filter((x) => x.requesterId === userId && x.status === 'Aprobada' && x.date >= today() && x.date <= limit)) {
    const already = db.notifications.some((n) => n.userId === userId && n.kind === 'recordatorio' && n.link === `/mi-espacio/reservas#${r.id}`)
    if (!already) notify(userId, 'recordatorio', { servicio: r.spaceName, fecha: `${fmt(r.date, "d 'de' MMMM")}, ${fmtTime(r.start)}` }, `/mi-espacio/reservas#${r.id}`)
  }
}

export const notificationsService: INotificationsService = {
  async listForUser(userId) {
    await delay(120)
    generateReminders(userId)
    return clone(db.notifications.filter((n) => n.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
  },
  async markRead(id) {
    const n = db.notifications.find((x) => x.id === id)
    if (n) n.read = true
  },
  async markAllRead(userId) {
    await delay(100)
    db.notifications.filter((n) => n.userId === userId).forEach((n) => (n.read = true))
  },
}
