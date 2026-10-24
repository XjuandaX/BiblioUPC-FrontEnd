import type { TabletLoan } from '@/types'
import { daysFromToday } from '@/utils/dates'

const at = (days: number, time: string) => new Date(`${daysFromToday(days)}T${time}:00`).toISOString()

/**
 * Préstamos de EJEMPLO. Los ids de tablets (tb3, tb7) coinciden con los equipos en estado "Prestada" del inventario.
 * `L-VENCIDO` ya pasó su hora de devolución: aparece en "Vencidos e incidencias".
 */
export const mockLoans: TabletLoan[] = [
  {
    id: 'TB-2026-0301',
    userId: 'u-e2',
    userName: 'Usuario Ficticio Uno',
    date: daysFromToday(-1),
    start: '08:00',
    end: '10:00',
    purpose: 'Lectura de artículos para el informe final',
    status: 'Entregada',
    createdAt: at(-2, '09:00'),
    tabletId: 'tb3',
    tabletCode: 'TAB-DEMO-003',
    delivery: { at: at(-1, '08:05'), by: 'Facilitador Demo', accessories: ['Cargador', 'Funda'], condition: 'Buen estado' },
  },
  {
    id: 'TB-2026-0302',
    userId: 'u-e3',
    userName: 'Usuario Ficticio Dos',
    date: daysFromToday(0),
    start: '16:00',
    end: '18:00',
    purpose: 'Consulta de bases de datos',
    status: 'Entregada',
    createdAt: at(-1, '15:00'),
    tabletId: 'tb7',
    tabletCode: 'TAB-DEMO-007',
    delivery: { at: at(0, '08:30'), by: 'Facilitador Demo', accessories: ['Cargador', 'Funda', 'Lápiz'], condition: 'Buen estado' },
  },
  {
    id: 'TB-2026-0303',
    userId: 'u-est',
    userName: 'Estudiante Demo',
    date: daysFromToday(2),
    start: '10:00',
    end: '12:00',
    purpose: 'Estudio individual',
    status: 'Reservada',
    createdAt: at(-1, '11:00'),
  },
  {
    id: 'TB-2026-0290',
    userId: 'u-e4',
    userName: 'Usuario Ficticio Tres',
    date: daysFromToday(-6),
    start: '14:00',
    end: '16:00',
    purpose: 'Trabajo en grupo',
    status: 'Devuelta',
    createdAt: at(-8, '10:00'),
    tabletId: 'tb2',
    tabletCode: 'TAB-DEMO-002',
    delivery: { at: at(-6, '14:02'), by: 'Facilitador Demo', accessories: ['Cargador', 'Funda', 'Lápiz'], condition: 'Buen estado' },
    return: { at: at(-6, '15:55'), by: 'Facilitador Demo', condition: 'Con novedad', accessories: ['Cargador', 'Funda'], notes: 'Se devolvió sin el lápiz y con un rayón en la pantalla.' },
  },
  {
    id: 'TB-2026-0288',
    userId: 'u-e2',
    userName: 'Usuario Ficticio Uno',
    date: daysFromToday(-9),
    start: '08:00',
    end: '10:00',
    purpose: 'Lectura',
    status: 'Devuelta',
    createdAt: at(-10, '09:00'),
    tabletId: 'tb1',
    tabletCode: 'TAB-DEMO-001',
    delivery: { at: at(-9, '08:01'), by: 'Facilitador Demo', accessories: ['Cargador', 'Funda'], condition: 'Buen estado' },
    return: { at: at(-9, '09:50'), by: 'Facilitador Demo', condition: 'Buen estado', accessories: ['Cargador', 'Funda'] },
  },
]
