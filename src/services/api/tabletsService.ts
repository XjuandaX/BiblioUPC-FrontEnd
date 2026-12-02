import { requestStatusLabel } from '@/config/requestStatus'
import { NoTabletsAvailable, type ITabletsService } from '../contracts'
import type { IncidentTypeCode, LoanStatus, ReturnCondition, Tablet, TabletIncident, TabletLoan, TabletNextSlot, TabletStatus } from '@/types'
import { ApiError, http } from './http'
import { fromList, hhmm, numId, toList, requesterBody } from './shared'

interface BackendTablet {
  id: number
  internal_code: string
  serial: string
  model: string
  accessories: string
  operational_status: 'OPERATIONAL' | 'MAINTENANCE' | 'DAMAGED' | 'RETIRED'
}

interface BackendRecord {
  delivered_at?: string
  returned_at?: string
  device_condition: 'GOOD' | 'MINOR_ISSUES' | 'DAMAGED'
  accessories: string
  observations: string
  responsible_signature?: import('@/types').StaffSignature | null
  responsible: string
}

interface BackendLoan {
  id: number
  request_id: number
  status: string
  tablet: string | null
  tablet_model: string | null
  reserved_date: string
  start_time: string
  due_date: string
  due_time: string
  conditions_accepted_at: string | null
  requester?: string
  requester_email?: string
  delivery?: BackendRecord | null
  return_record?: BackendRecord | null
  incidents?: { incident_type: IncidentTypeCode; incident_type_display: string; description: string }[]
}

const STATUS_FROM_BACKEND: Record<BackendTablet['operational_status'], TabletStatus> = {
  OPERATIONAL: 'Disponible',
  MAINTENANCE: 'En mantenimiento',
  DAMAGED: 'Dañada',
  RETIRED: 'Dada de baja',
}
const STATUS_TO_BACKEND: Partial<Record<TabletStatus, BackendTablet['operational_status']>> = {
  Disponible: 'OPERATIONAL',
  'En mantenimiento': 'MAINTENANCE',
  Dañada: 'DAMAGED',
  'Dada de baja': 'RETIRED',
}

const LOAN_STATUS: Record<string, LoanStatus> = {
  PENDING: 'Reservada',
  APPROVED: 'Reservada',
  IN_PROGRESS: 'Entregada',
  COMPLETED: 'Devuelta',
  OVERDUE: 'Vencida',
  CANCELLED: 'Cancelada',
  REJECTED: 'Cancelada',
}

/** Estados del backend que corresponden a los del portal (`status=PENDING,APPROVED`). */
const backendStatuses = (status: LoanStatus[]) => Object.keys(LOAN_STATUS).filter((code) => status.includes(LOAN_STATUS[code]))

const CONDITION_LABEL = { GOOD: 'Buen estado', MINOR_ISSUES: 'Con novedades menores', DAMAGED: 'Dañada' }
const conditionToBackend = (text: string) => (/da[ñn]/i.test(text) ? 'DAMAGED' : /buen/i.test(text) && !/novedad/i.test(text) ? 'GOOD' : 'MINOR_ISSUES')

const toTablet = (t: BackendTablet, lent: Set<string>): Tablet => ({
  id: String(t.id),
  code: t.internal_code,
  serial: t.serial,
  model: t.model,
  accessories: toList(t.accessories),
  status: t.operational_status === 'OPERATIONAL' && lent.has(t.internal_code) ? 'Prestada' : STATUS_FROM_BACKEND[t.operational_status],
})

const toLoan = (l: BackendLoan): TabletLoan => ({
  id: `TB-${l.id}`,
  userId: '',
  userName: l.requester ?? '',
  date: l.reserved_date,
  start: hhmm(l.start_time),
  end: hhmm(l.due_time),
  statusLabel: requestStatusLabel(l.status, l.status, true),
  status: LOAN_STATUS[l.status] ?? 'Reservada',
  createdAt: l.conditions_accepted_at ?? `${l.reserved_date}T${l.start_time}`,
  tabletCode: l.tablet ?? undefined,
  tabletId: l.tablet ?? undefined,
  delivery: l.delivery
    ? { at: l.delivery.delivered_at ?? '', by: l.delivery.responsible, signature: l.delivery.responsible_signature, accessories: toList(l.delivery.accessories), condition: CONDITION_LABEL[l.delivery.device_condition], notes: l.delivery.observations || undefined }
    : undefined,
  return: l.return_record
    ? {
        at: l.return_record.returned_at ?? '',
        by: l.return_record.responsible,
        signature: l.return_record.responsible_signature,
        condition: (l.return_record.device_condition === 'GOOD' ? 'Buen estado' : 'Con novedad') as ReturnCondition,
        accessories: toList(l.return_record.accessories),
        notes: l.return_record.observations || undefined,
      }
    : undefined,
  overdueNotified: l.incidents?.some((i) => i.incident_type === 'OVERDUE'),
  incidents: l.incidents?.map((i) => ({ type: i.incident_type, typeLabel: i.incident_type_display, description: i.description })),
})

const loanPk = (id: string) => numId(id)

interface BackendIncident {
  id: number
  loan_id: number
  request_id: number
  tablet: string | null
  requester: string
  incident_type: IncidentTypeCode
  incident_type_display: string
  description: string
  reported_by: string | null
  created_at: string
}

const toIncident = (i: BackendIncident): TabletIncident => ({
  id: String(i.id),
  loanId: `TB-${i.loan_id}`,
  tabletCode: i.tablet ?? undefined,
  requesterName: i.requester,
  type: i.incident_type,
  typeLabel: i.incident_type_display,
  description: i.description,
  reportedBy: i.reported_by ?? undefined,
  createdAt: i.created_at,
})

export const tabletsService: ITabletsService = {
  async list() {
    // "Prestada" se deduce de los préstamos entregados sin devolver: solo se piden esos.
    const [tablets, loans] = await Promise.all([http.all<BackendTablet>('/tablets/manage/'), http.all<BackendLoan>('/tablets/manage/loans/', { status: 'IN_PROGRESS,OVERDUE' })])
    const lent = new Set(loans.filter((l) => l.tablet).map((l) => l.tablet as string))
    return tablets.map((t) => toTablet(t, lent))
  },

  async save(tablet) {
    const body: Record<string, unknown> = { internal_code: tablet.code }
    if (tablet.serial !== undefined) body.serial = tablet.serial
    if (tablet.model !== undefined) body.model = tablet.model
    if (tablet.accessories) body.accessories = fromList(tablet.accessories)
    if (tablet.status && STATUS_TO_BACKEND[tablet.status]) body.operational_status = STATUS_TO_BACKEND[tablet.status]
    const saved = tablet.id ? await http.patch<BackendTablet>(`/tablets/manage/${loanPk(tablet.id)}/`, body) : await http.post<BackendTablet>('/tablets/manage/', body)
    return toTablet(saved, new Set())
  },

  async setStatus(id, status) {
    const target = STATUS_TO_BACKEND[status]
    if (!target) throw new ApiError('Una tablet queda "Prestada" al entregarla en un préstamo; no se cambia a mano.', 400)
    return toTablet(await http.patch<BackendTablet>(`/tablets/manage/${loanPk(id)}/`, { operational_status: target }), new Set())
  },

  async availability(date, hours) {
    const res = await http.get<{ total?: number; slots: { start: string; end: string; available: number }[] }>('/tablets/availability/', { query: { date, hours } })
    return { total: res.total, slots: res.slots.map((s) => ({ start: hhmm(s.start), end: hhmm(s.end), available: s.available })) }
  },

  async requestLoan(_userId, payload) {
    // La tablet concreta se asigna al entregarla (la respuesta trae `tablet: null`); el backend fija la hora de devolución.
    try {
      return toLoan(await http.post<BackendLoan>('/tablets/loans/', { date: payload.date, start_time: payload.start, hours: payload.hours, ...requesterBody(payload.requester), accept_terms: true }))
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        const next = ((e.data as { next_slots?: { date: string; start: string; end: string; available: number }[] } | undefined)?.next_slots ?? []).map(
          (s): TabletNextSlot => ({ date: s.date, start: hhmm(s.start), end: hhmm(s.end), available: s.available }),
        )
        throw new NoTabletsAvailable(e.message, next)
      }
      throw e
    }
  },

  async getManagedLoan(id) {
    return toLoan(await http.get<BackendLoan>(`/tablets/manage/loans/${loanPk(id)}/`))
  },

  async listLoans(filter) {
    const mine = !!filter?.userId
    const list = await http.all<BackendLoan>(mine ? '/tablets/loans/' : '/tablets/manage/loans/')
    return list.map(toLoan).sort((a, b) => `${b.date}${b.start}`.localeCompare(`${a.date}${a.start}`))
  },

  async listLoansPage({ status, hasIncident, ...query }) {
    const { items, count } = await http.page<BackendLoan>('/tablets/manage/loans/', query, {
      status: status?.length ? backendStatuses(status).join(',') : undefined,
      has_incident: hasIncident === undefined ? undefined : String(hasIncident),
    })
    return { items: items.map(toLoan), count }
  },

  async cancelLoan(id, reason) {
    return toLoan(await http.post<BackendLoan>(`/tablets/loans/${loanPk(id)}/cancel/`, { reason: reason ?? '' }))
  },

  async cancelLoanAsStaff(id, reason, category) {
    return toLoan(await http.post<BackendLoan>(`/tablets/manage/loans/${loanPk(id)}/cancel/`, { reason, reason_category: category }))
  },

  async registerDelivery(id, data) {
    const res = await http.post<BackendLoan>(`/tablets/manage/loans/${loanPk(id)}/deliver/`, {
      tablet: data.tabletCode.trim(),
      device_condition: conditionToBackend(data.condition),
      accessories: fromList(data.accessories),
      observations: data.notes ?? '',
    })
    return toLoan(res)
  },

  async listIncidents(filter) {
    const list = await http.all<BackendIncident>('/tablets/incidents/', { type: filter?.type, from: filter?.from, to: filter?.to })
    return list.map(toIncident).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  },

  async registerReturn(id, data) {
    const damaged = data.condition === 'Con novedad' && /da[ñn]/i.test(data.notes ?? '')
    const res = await http.post<BackendLoan>(`/tablets/manage/loans/${loanPk(id)}/return/`, {
      device_condition: damaged ? 'DAMAGED' : conditionToBackend(data.condition),
      accessories: fromList(data.accessories),
      observations: data.notes ?? '',
      ...(damaged ? { damage_description: data.notes } : {}),
    })
    return toLoan(res)
  },
}
