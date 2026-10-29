import type { AppNotification } from '@/types'

const ago = (hours: number) => new Date(Date.now() - hours * 3600_000).toISOString()

/** Notificaciones de ejemplo del usuario demo. */
export const mockNotifications: AppNotification[] = [
  { id: 'n-1', userId: 'u-est', kind: 'aprobada', title: 'Solicitud aprobada', message: 'Hola Valentina Ríos Mendoza, tu solicitud de Asesoría: Bases de datos y catálogo fue aprobada.', createdAt: ago(30), read: false, emailStatus: 'Enviada', link: '/mi-espacio/solicitudes' },
  { id: 'n-2', userId: 'u-est', kind: 'rechazada', title: 'Solicitud rechazada', message: 'Hola Valentina Ríos Mendoza, tu reserva de Sala de Reuniones 1 no pudo ser aprobada. Motivo: Mantenimiento técnico programado en el sistema eléctrico.', createdAt: ago(80), read: true, emailStatus: 'Enviada', link: '/mi-espacio/reservas' },
]
