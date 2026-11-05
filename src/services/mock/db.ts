/**
 * Base de datos EN MEMORIA de la demostración. Se reinicia al recargar la página.
 * Es la única fuente de verdad de los servicios mock, para que una acción
 * (p. ej. aprobar una capacitación) se refleje en todas las pantallas.
 */
import { clone } from '@/utils/misc'
import { mockRegistrationRequests, mockUsers } from '@/mocks/users'
import { mockRequests } from '@/mocks/requests'
import { mockTrainingLines, mockTrainingRequests } from '@/mocks/training'
import { mockAdvisoryTopics, mockAppointments } from '@/mocks/advisories'
import { mockBlocks, mockReservations, mockSpaces } from '@/mocks/spaces'
import { mockTablets } from '@/mocks/tablets'
import { mockContents } from '@/mocks/contents'
import { mockEmailTemplates, mockSettings } from '@/mocks/settings'
import { mockActivities } from '@/mocks/activities'
import { mockNotifications } from '@/mocks/notifications'
import { mockLoans } from '@/mocks/tabletLoans'
import { mockManagedResources, mockResourceCategories } from '@/mocks/resources'
import type { RegistrationPayload, RegistrationRequest, RequestStatus, ServiceRequest } from '@/types'

export const db = {
  users: clone(mockUsers),
  /** Solicitudes de cuenta de docentes y administrativos (con los datos del formulario), solo en memoria. */
  registrationRequests: clone(mockRegistrationRequests) as (RegistrationRequest & { payload?: RegistrationPayload })[],
  requests: clone(mockRequests),
  trainingLines: clone(mockTrainingLines),
  trainingRequests: clone(mockTrainingRequests),
  topics: clone(mockAdvisoryTopics),
  appointments: clone(mockAppointments),
  spaces: clone(mockSpaces),
  reservations: clone(mockReservations),
  blocks: clone(mockBlocks),
  tablets: clone(mockTablets),
  contents: clone(mockContents),
  settings: clone(mockSettings),
  templates: clone(mockEmailTemplates),
  activities: clone(mockActivities),
  notifications: clone(mockNotifications),
  loans: clone(mockLoans),
  resourceCategories: clone(mockResourceCategories),
  resources: clone(mockManagedResources),
}

export function pushRequest(r: ServiceRequest) {
  db.requests.unshift(r)
}

/** Mantiene sincronizado el estado visible en "Mis solicitudes". */
export function syncRequest(id: string, status: RequestStatus, reason?: string) {
  const r = db.requests.find((x) => x.id === id)
  if (!r) return
  r.status = status
  r.updatedAt = new Date().toISOString()
  if (reason) r.reason = reason
}
