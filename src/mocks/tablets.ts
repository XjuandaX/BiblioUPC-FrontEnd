import type { Tablet, TabletStatus } from '@/types'

const statuses: TabletStatus[] = ['Disponible', 'Disponible', 'Prestada', 'Disponible', 'En mantenimiento', 'Disponible', 'Prestada', 'No disponible', 'Disponible', 'Disponible', 'Disponible', 'Disponible', 'En mantenimiento', 'Disponible']

/** Inventario ficticio: códigos y seriales generados para la demostración. */
export const mockTablets: Tablet[] = statuses.map((status, i) => ({
  id: `tb${i + 1}`,
  code: `TAB-DEMO-${String(i + 1).padStart(3, '0')}`,
  serial: `SN-DEMO-${String(7000 + i * 13)}`,
  model: i % 3 === 0 ? 'Modelo Demo X' : 'Modelo Demo Y',
  accessories: i % 2 === 0 ? ['Cargador', 'Funda'] : ['Cargador', 'Funda', 'Lápiz'],
  status,
}))
