export type Role = 'visitante' | 'estudiante' | 'facilitador' | 'administrador'

/**
 * Áreas de gestión que el administrador puede asignar a un facilitador.
 * El administrador tiene acceso a todas.
 */
export type Area = 'asesorias' | 'capacitaciones' | 'actividades' | 'espacios' | 'tablets'

export interface User {
  id: string
  name: string
  email: string
  role: Role
  program: string
  /** Facultad del programa (en el backend se guarda en `department`). */
  faculty?: string
  /** Número de semestre (p. ej. "5") o periodo académico (p. ej. "2026-1"). */
  semester?: string
  active: boolean
  phone?: string
  /** Foto de perfil (data URL). */
  photo?: string
  /** Áreas de gestión asignadas (solo facilitadores). */
  areas: Area[]
  userType?: string
  /** false hasta que el usuario completa su perfil la primera vez (HU-06). */
  profileComplete: boolean
}

export type RequestStatus =
  | 'Pendiente'
  | 'En revisión'
  | 'Aprobada'
  | 'Rechazada'
  | 'Completada'
  | 'Cancelada'

export type ServiceKind = 'capacitacion' | 'asesoria' | 'espacio' | 'tablet' | 'deposito'

export interface ServiceRequest {
  id: string // radicado
  userId: string
  kind: ServiceKind
  title: string
  status: RequestStatus
  createdAt: string // ISO
  updatedAt: string // ISO
  scheduledFor?: string // yyyy-MM-dd
  detail?: string
  reason?: string // motivo de rechazo / cancelación
  /** Estado tal como lo nombra el backend (p. ej. "Nueva fecha propuesta", "En curso", "Vencida"). */
  statusLabel?: string
  /** Id de la solicitud en el backend (para consultar su detalle e historial). */
  requestId?: number
  /** false si el portal no puede cancelar este tipo de solicitud. */
  cancellable?: boolean
  /** La capacitación tiene una nueva fecha propuesta esperando la respuesta del usuario (HU-12, CA4). */
  awaitingAnswer?: boolean
}

export interface RequestHistoryEntry {
  at: string // ISO
  status: string
  by?: string
  reason?: string
}

/** Un cambio de estado de una solicitud del usuario («Mi actividad»). */
export interface ActivityEntry extends RequestHistoryEntry {
  service: string
  requestId?: number
}

/** Detalle de una solicitud en "Mis solicitudes" (HU-08, CA2). */
export interface ServiceRequestDetail {
  fields: { label: string; value: string }[]
  history: RequestHistoryEntry[]
  proposal?: { date: string; time: string }
  closedAt?: string
}

export type Modality = 'Presencial' | 'Virtual'

export interface TrainingLine {
  id: string
  name: string
  description: string
  active: boolean
  /** Solo en datos de demostración: el backend no maneja duración ni modalidad por línea. */
  durationHours?: number
  modality?: Modality
}

export interface TrainingRequest {
  id: string
  requesterId: string
  requesterName: string
  lineId: string
  lineName: string
  modality: Modality
  date: string // yyyy-MM-dd
  time: string // HH:mm
  objective: string
  group: string
  participants: number
  status: RequestStatus
  statusLabel?: string
  requesterEmail?: string
  assignee?: string
  assigneeId?: string
  proposedDate?: string
  proposedTime?: string
  decisionReason?: string
  result?: string
  actualParticipants?: number
  createdAt?: string
  history?: RequestHistoryEntry[]
}

/** Objeto JSON que el formulario RF10 enviará a la API. */
export type TrainingRequestPayload = Pick<
  TrainingRequest,
  'modality' | 'lineId' | 'date' | 'time' | 'objective' | 'group' | 'participants'
>

export interface AdvisoryTopic {
  id: string
  name: string
  description: string
  icon: string
  facilitatorId: string
  facilitatorName: string
  /** Franjas recurrentes que el administrador bloquea para este tema: "<díaSemana>-<HH:mm>" (1=lunes … 6=sábado). */
  blockedSlots: string[]
  capacity: number // cupos por franja
  modalities: Modality[]
  validFrom: string
  validTo: string
  exceptions: string[] // fechas yyyy-MM-dd sin atención
  active: boolean
}

export type SlotState = 'Disponible' | 'Ocupado' | 'No disponible'

export interface AdvisorySlot {
  date: string
  time: string
  state: SlotState
}

export interface Appointment {
  id: string
  topicId: string
  topicName: string
  facilitatorId: string
  date: string
  time: string
  modality: Modality
  requesterId: string
  requesterName: string
  requesterProgram: string
  requesterEmail: string
  need: string
  status: 'Agendada' | 'Completada' | 'Inasistencia' | 'Cancelada'
  result?: string
}

export interface AppointmentPayload {
  topicId: string
  date: string
  time: string
  modality: Modality
  faculty: string
  program: string
  need: string
}

export type SpaceStatus = 'Activo' | 'Inactivo' | 'En mantenimiento'

export interface Space {
  id: string
  name: string
  kind: string
  /** "Biblioteca piso 1" o "Biblioteca piso 2" (ver `config/spaces.ts`); vacío si no se conoce. */
  location: string
  description: string
  /** Capacidad máxima de personas. */
  capacity: number
  photo: string
  openTime: string
  closeTime: string
  status: SpaceStatus
  /** Etiquetas que se derivan de datos del backend (p. ej. aprobación automática); no se editan. */
  features: string[]
}

export interface ReservationEvent {
  at: string
  by: string
  action: string
  reason?: string
}

export interface Reservation {
  id: string
  spaceId: string
  spaceName: string
  requesterId: string
  requesterName: string
  date: string
  start: string
  end: string
  purpose: string
  attendees: number
  status: RequestStatus
  history: ReservationEvent[]
}

export interface ReservationPayload {
  spaceId: string
  date: string
  start: string
  end: string
  purpose: string
  attendees: number
  onBehalfOf?: string
}

export type CellState = 'Disponible' | 'Reservado' | 'Bloqueado' | 'Cerrado'

export interface SpaceBlock {
  id: string
  spaceId: string
  from: string
  to: string
  /** Si se indican, el bloqueo solo cubre esa franja de cada día; si no, es de día completo. */
  startTime?: string
  endTime?: string
  kind: 'Evento institucional' | 'Mantenimiento' | 'Cierre administrativo'
  reason: string
}

export type TabletStatus = 'Disponible' | 'Prestada' | 'En mantenimiento' | 'No disponible'

export interface Tablet {
  id: string
  code: string
  serial: string
  model: string
  accessories: string[]
  status: TabletStatus
}

export type ContentType = 'Servicio' | 'Aviso' | 'Informativo'
export type ContentStatus = 'Publicado' | 'Borrador' | 'Oculto'

export interface ContentItem {
  id: string
  title: string
  type: ContentType
  status: ContentStatus
  location: string
  body: string
  updatedAt: string
  order: number
}

export type Tone = 'violet' | 'cyan' | 'lime' | 'orange' | 'brand'

export interface ServiceInfo {
  id: string
  name: string
  tag: string
  description: string
  audience: string
  howTo: string
  schedule: string
  /** Ruta interna o URL externa; vacía = servicio presencial sin enlace. */
  to: string
  tone: Tone
  icon: string
  /** false = temporalmente inactivo: se muestra deshabilitado (HU-01). */
  available?: boolean
  /** Pide iniciar sesión antes de abrir `to`. */
  requiresLogin?: boolean
}

/** Recurso académico publicado (base de datos suscrita o recurso institucional) (HU-03). */
export interface ResourceResult {
  id: string
  title: string
  /** Categoría a la que pertenece (p. ej. "Bases de datos suscritas"). */
  category: string
  description: string
  /** Enlace al recurso (null si requiere iniciar sesión y no hay sesión). */
  url?: string | null
  requiresLogin?: boolean
}

/** Categoría de recursos académicos (gestión). */
export interface ResourceCategory {
  id: string
  name: string
  description: string
  order: number
}

/** Recurso académico tal como lo administra la Biblioteca (activos e inactivos). */
export interface ManagedResource {
  id: string
  categoryId: string
  categoryName: string
  name: string
  description: string
  url: string
  requiresLogin: boolean
  active: boolean
  order: number
}

export interface ActivityItem {
  id: string
  title: string
  description: string
  date: string // yyyy-MM-dd
  time: string // HH:mm
  place: string
  /** Breve resumen de lo ocurrido (solo actividades ya realizadas). */
  summary?: string
}

/** Filtros de estadísticas (HU-26). Las fechas son las del servicio, ambas incluidas. */
export interface StatsFilters {
  from: string // yyyy-MM-dd
  to: string // yyyy-MM-dd
  service: 'todos' | Exclude<ServiceKind, 'deposito'>
  userType: 'todos' | 'Estudiante' | 'Docente' | 'Administrativo'
  modality: 'todas' | Modality | 'Híbrida'
  /** Estado del backend: PENDING, APPROVED, REJECTED, CANCELLED, RESCHEDULE_PROPOSED, IN_PROGRESS, OVERDUE, COMPLETED. */
  status: 'todos' | string
  program: string // '' = todos
}

/** Una serie lista para graficar. */
export interface StatsPoint {
  label: string
  value: number
}

export interface StatsReport {
  from: string
  to: string
  total: number
  byService: StatsPoint[]
  byMonth: StatsPoint[] // label = yyyy-MM
  byUserType: StatsPoint[]
  byProgram: StatsPoint[]
  byStatus: StatsPoint[]
  byModality: StatsPoint[]
  /** Mensaje del backend cuando no hay datos (CA3). */
  message?: string
}

export interface StatsExport {
  blob: Blob
  filename: string
}

/** Guía de autoarchivo y Repositorio Institucional (HU-11). */
export interface SelfArchiveInfo {
  guide: { title: string; body: string; updatedAt?: string } | null
  repositoryUrl: string | null
  message?: string
}

export interface RepositoryStatus {
  available: boolean
  url: string | null
  message?: string
}

export interface AcademicPeriod {
  id: string
  name: string
  start: string
  end: string
  current: boolean
}

export interface Holiday {
  id: string
  date: string
  name: string
}

export interface OpeningHour {
  day: number // 0=domingo … 6=sábado
  closed: boolean
  open: string
  close: string
}

export type EmailEvent =
  | 'REQUEST_CREATED'
  | 'REQUEST_APPROVED'
  | 'REQUEST_REJECTED'
  | 'REQUEST_MODIFIED'
  | 'REQUEST_CANCELLED'
  | 'REQUEST_COMPLETED'
  | 'RESCHEDULE_PROPOSED'
  | 'REMINDER'
  | 'LOAN_OVERDUE_USER'
  | 'LOAN_OVERDUE_STAFF'
export type EmailService = '' | 'TRAINING' | 'ADVISORY' | 'SPACE_RESERVATION' | 'TABLET_LOAN'

/** Texto de un correo automático (HU-28). Sin plantilla activa para un evento, el backend no envía ese correo. */
export interface EmailTemplate {
  id: string
  name: string
  event: EmailEvent
  /** '' = todos los servicios. */
  service: EmailService
  subject: string
  /** Variables entre llaves sencillas, p. ej. {first_name}. */
  body: string
  active: boolean
}

/** Parámetros generales administrables (HU-28 / RF28). */
export interface GeneralSettings {
  periods: AcademicPeriod[]
  holidays: Holiday[]
  openingHours: OpeningHour[]
  minHoursToRequest: number
  minHoursToCancel: number
  /** Dirección de depósito del Repositorio Institucional (HU-11). Vacía = no configurada. */
  repositoryUrl: string
}

export type NotificationKind = 'creada' | 'aprobada' | 'rechazada' | 'modificada' | 'cancelada' | 'finalizada' | 'fecha' | 'bloqueo' | 'recordatorio' | 'vencido'
export type NotificationStatus = 'Enviada' | 'Pendiente' | 'Fallida'

/** Notificación a un usuario (se envía por correo y se muestra en la campana). */
export interface AppNotification {
  id: string
  userId: string
  kind: NotificationKind
  title: string
  message: string
  createdAt: string // ISO
  read: boolean
  /** Estado del envío del correo electrónico (el backend no lo expone en la campana). */
  emailStatus?: NotificationStatus
  link?: string
}

/** Franja libre sugerida como alternativa a un horario no disponible. */
export interface SlotSuggestion {
  date: string
  start: string
  end: string
}

/** Estado de un préstamo de tablet. "Vencida" = pasó la hora de devolución sin registrarla. */
export type LoanStatus = 'Reservada' | 'Entregada' | 'Devuelta' | 'Vencida' | 'Cancelada'
export type ReturnCondition = 'Buen estado' | 'Con novedad'

export interface TabletLoan {
  id: string // radicado
  userId: string
  userName: string
  date: string // yyyy-MM-dd
  start: string
  end: string // hora límite de devolución
  purpose: string
  status: LoanStatus
  createdAt: string
  tabletId?: string
  tabletCode?: string
  delivery?: { at: string; by: string; accessories: string[]; condition: string; notes?: string }
  return?: { at: string; by: string; condition: ReturnCondition; accessories: string[]; notes?: string }
  /** Se avisó al usuario y al responsable del vencimiento. */
  overdueNotified?: boolean
}

export interface TabletAvailability {
  total: number
  available: number
}

/** Tipo de usuario en la Universidad (el `user_type` del backend). Es distinto del rol en el portal. */
export type UserTypeName = 'Estudiante' | 'Docente' | 'Administrativo'

/** Datos del formulario de registro: paso 1 para todos y paso 2 (académico) solo para estudiantes. */
export interface RegistrationPayload {
  firstName: string
  lastName: string
  userType: UserTypeName
  email: string
  password: string
  phone: string
  faculty?: string
  program?: string
  semester?: string
}

export type RegistrationStatus = 'Pendiente' | 'Aprobada' | 'Rechazada'

/** Solicitud de cuenta de un docente o administrativo, que el administrador aprueba o rechaza. */
export interface RegistrationRequest {
  id: string
  name: string
  email: string
  userType: Exclude<UserTypeName, 'Estudiante'>
  phone: string
  createdAt: string
  status: RegistrationStatus
  reason?: string
}
