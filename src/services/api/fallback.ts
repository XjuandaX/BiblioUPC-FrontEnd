import type { IAdvisoryService, ITabletsService } from '../contracts'
import { mockImplementation as mock } from '../mock'

/**
 * Mientras el backend no tenga estos datos cargados, los listados de gestión se completan con información
 * de muestra para que los módulos sean utilizables. Esos registros viven solo en memoria: no se persisten,
 * y cualquier operación sobre ellos se resuelve localmente (sin llamar a la API).
 * Cuando el backend devuelve datos reales, estos envoltorios no intervienen.
 *
 * Los usuarios nunca se completan con muestras: el backend rechaza (400) a quien no exista o no tenga el rol,
 * así que los selectores de personas (facilitador de una jornada, reserva en nombre de un tercero) solo
 * ofrecen cuentas reales.
 */

const isBackendNumber = (id: string) => /^\d+$/.test(id)
/** Radicados que entrega el backend: AS-12, TB-7. Los de muestra llevan el año (AS-2026-0412). */
const isBackendRef = (prefix: string, id: string) => new RegExp(`^${prefix}-\\d+$`).test(id)

export function withAdvisoryFallback(real: IAdvisoryService): IAdvisoryService {
  const sample = (topicId: string) => !isBackendNumber(topicId)
  return {
    ...real,
    async listTopics(onlyActive) {
      const topics = await real.listTopics(onlyActive)
      return topics.length ? topics : mock.advisory.listTopics(onlyActive)
    },
    async listTopicsPage(query) {
      const page = await real.listTopicsPage(query)
      return page.count || query.search ? page : mock.advisory.listTopicsPage(query)
    },
    saveTopic: (topic) => (topic.id && sample(topic.id) ? mock.advisory.saveTopic(topic) : real.saveTopic(topic)),
    getSlots: (topicId, week) => (sample(topicId) ? mock.advisory.getSlots(topicId, week) : real.getSlots(topicId, week)),
    getMonth: (topicId, month) => (sample(topicId) ? mock.advisory.getMonth(topicId, month) : real.getMonth(topicId, month)),
    book: (userId, payload) => (sample(payload.topicId) ? mock.advisory.book(userId, payload) : real.book(userId, payload)),
    cancelAppointment: (id) => (isBackendRef('AS', id) ? real.cancelAppointment(id) : mock.advisory.cancelAppointment(id)),
    reschedule: (id, target) => (isBackendRef('AS', id) ? real.reschedule(id, target) : mock.advisory.reschedule(id, target)),
    recordResult: (id, result) => (isBackendRef('AS', id) ? real.recordResult(id, result) : mock.advisory.recordResult(id, result)),
    markNoShow: (id, note) => (isBackendRef('AS', id) ? real.markNoShow(id, note) : mock.advisory.markNoShow(id, note)),
  }
}

export function withTabletsFallback(real: ITabletsService): ITabletsService {
  return {
    ...real,
    async list() {
      const tablets = await real.list()
      return tablets.length ? tablets : mock.tablets.list()
    },
    save: (tablet) => (tablet.id && !isBackendNumber(tablet.id) ? mock.tablets.save(tablet) : real.save(tablet)),
    setStatus: (id, status) => (isBackendNumber(id) ? real.setStatus(id, status) : mock.tablets.setStatus(id, status)),
    async listLoans(filter) {
      const loans = await real.listLoans(filter)
      // Solo la vista de gestión (sin filtro de usuario) se completa con préstamos de muestra.
      return loans.length || filter?.userId ? loans : mock.tablets.listLoans(filter)
    },
    async listLoansPage(query) {
      const page = await real.listLoansPage(query)
      if (page.count) return page
      // Una página vacía por el filtro o la búsqueda no es una bandeja vacía: las muestras solo entran si no hay ningún préstamo.
      const filtered = !!query.search || !!query.status?.length || query.hasIncident !== undefined
      const any = filtered && (await real.listLoansPage({ page: 1, pageSize: 1 })).count > 0
      return any ? page : mock.tablets.listLoansPage(query)
    },
    registerDelivery: (id, data) => (isBackendRef('TB', id) ? real.registerDelivery(id, data) : mock.tablets.registerDelivery(id, data)),
    registerReturn: (id, data) => (isBackendRef('TB', id) ? real.registerReturn(id, data) : mock.tablets.registerReturn(id, data)),
    cancelLoan: (id) => (isBackendRef('TB', id) ? real.cancelLoan(id) : mock.tablets.cancelLoan(id)),
  }
}
