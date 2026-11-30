/**
 * Rol del usuario en el portal. El personal tiene tres roles (administrador de la biblioteca, facilitador y
 * gestor de espacios); la comunidad (estudiantes, docentes y administrativos) no tiene ninguno: aquí se
 * representa como `estudiante` y `visitante` es quien no ha iniciado sesión.
 */
export type Role = 'visitante' | 'estudiante' | 'facilitador' | 'gestor_espacios' | 'administrador'

/**
 * Áreas de gestión que el administrador puede asignar a un facilitador.
 * El administrador tiene acceso a todas.
 */
export type Area = 'asesorias' | 'capacitaciones' | 'espacios' | 'tablets'

export interface StaffSignature {
  path: string
  width: number
  height: number
  signed_at: string
}

export interface User {
  signature?: StaffSignature | null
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
  /** URL de la foto de perfil (`photo` de `/me/`); en la demostración, un data URL. */
  photo?: string
  /** Sede (`campus`). */
  campus?: Campus
  /** Cargo del personal (`position`): sale en la constancia del préstamo de tablet. */
  position?: string
  /** Áreas de gestión que le dan sus roles (facilitador: asesorías y capacitaciones; gestor: espacios). */
  areas: Area[]
  userType?: string
  /** Roles tal como llegan del backend (código o nombre). Sirve para mostrar roles anteriores que ya no se usan. */
  backendRoles?: string[]
  /** Códigos de permiso del backend (`/me/access/`). Solo se conocen para el usuario de la sesión. */
  permissions?: string[]
  /** Cédula o código institucional (`institutional_id`). */
  institutionalId?: string
  /** true = debe aceptar la versión vigente de la política de datos antes de seguir (`privacy_acceptance_required`). */
  privacyRequired?: boolean
  /** Fecha en que aceptó la política de datos. */
  privacyAcceptedAt?: string
}

/** Sedes de la Universidad (`campus` del backend). */
export type Campus = 'VALLEDUPAR' | 'AGUACHICA'

/** Lo que se puede cambiar del propio perfil (`PATCH /me/`). La foto va como archivo; null la quita. */
export type ProfilePatch = Partial<Pick<User, 'phone' | 'program' | 'faculty' | 'semester' | 'position' | 'signature'>> & {
  campus?: Campus | ''
  photo?: File | null
}

/**
 * «Tus datos» de una solicitud (asesoría, capacitación, reserva y tablet). Lo que no se envíe lo toma el backend del
 * perfil; lo que se corrija queda solo en esa solicitud.
 */
export interface RequesterData {
  contactPhone?: string
  campus?: Campus | ''
  educationLevel?: EducationLevel
  faculty?: string
  program?: string
  semester?: string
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
  /** Calificación (1 a 5) que da quien la pidió, una sola vez, cuando ya terminó (2.1.0). */
  qualityRating?: number | null
  qualityComment?: string
  /** Novedades que escribió quien la pidió. */
  notes?: string
}

/** Objeto JSON que el formulario RF10 enviará a la API. */
export type TrainingRequestPayload = Pick<
  TrainingRequest,
  'modality' | 'lineId' | 'date' | 'time' | 'objective' | 'group' | 'participants'
> & {
  /** Novedades (hasta 500 caracteres). */
  notes?: string
  /** «Tus datos» (2.1.0). */
  requester?: RequesterData
}

/** Tema de asesoría. Ya no tiene jornadas ni franjas: la Biblioteca asigna la fecha al aprobar cada solicitud. */
export interface AdvisoryTopic {
  id: string
  name: string
  description: string
  icon: string
  active: boolean
}

/**
 * Estado de una asesoría. Pendiente → (la Biblioteca aprueba con fecha) Aprobada → Completada o Inasistencia.
 * Pendiente también puede terminar Rechazada o Cancelada; Aprobada, Cancelada.
 */
export type AppointmentStatus = 'Pendiente' | 'Aprobada' | 'Completada' | 'Inasistencia' | 'Cancelada' | 'Rechazada'

export type EducationLevel = 'UNDERGRADUATE' | 'POSTGRADUATE' | 'OTHER'

export interface AppointmentRequester {
  name: string
  email: string
  /** "Estudiante", "Docente" o "Administrativo". */
  userType: string
  phone: string
}

/** Solicitud de asesoría (HU-14). La fecha real (`date`, `time`) solo existe cuando la Biblioteca la aprueba. */
export interface Appointment {
  statusLabel?: string
  /** Radicado del portal: AS-<id>. */
  id: string
  /** Id de la solicitud en el backend (`request_id`): el de «Mis solicitudes» y el del QR de asistencia. */
  requestId?: number
  topicId: string
  topicName: string
  status: AppointmentStatus
  modality: Modality
  need: string
  /** Fecha y hora que pidió el usuario. */
  desiredDate: string
  desiredTime: string
  /** Fecha y horas asignadas al aprobar (vacías mientras está pendiente). */
  date: string
  time: string
  endTime: string
  facilitatorName?: string
  virtualLink?: string
  educationLevel?: EducationLevel
  faculty?: string
  program?: string
  semester?: string
  subject?: string
  groupSize: number
  /** Nombres de los demás integrantes (groupSize - 1). */
  members: string[]
  contactPhone?: string
  /** Radicado de la solicitud que se reprogramó para crear esta. */
  rescheduledFrom?: string
  /** Datos del solicitante (bandeja de la Biblioteca y agenda del facilitador). */
  requester?: AppointmentRequester
  attended?: boolean | null
  /** Calificación de la calidad (1 a 5) que da quien pidió la asesoría, una sola vez, después de asistir. */
  qualityRating?: number | null
  /** Comentario opcional de esa calificación. */
  qualityComment?: string
  result?: string
  /** Motivo del rechazo o de la cancelación. */
  reason?: string
  createdAt?: string
  history?: RequestHistoryEntry[]
}

/** Formulario de solicitud de asesoría. */
export interface AppointmentPayload {
  topicId: string
  modality: Modality
  need: string
  desiredDate: string
  desiredTime: string
  educationLevel: EducationLevel
  faculty: string
  program: string
  semester: string
  subject: string
  /** Personas en total, incluida quien solicita. */
  groupSize: number
  members: string[]
  contactPhone: string
  campus?: Campus | ''
  /** Novedades. */
  notes?: string
}

/** La Biblioteca aprueba una asesoría asignándole fecha (y, si quiere, hora de fin, facilitador y enlace). */
export interface AppointmentApproval {
  date: string
  start: string
  end?: string
  /** Id del usuario con rol Facilitador; vacío = la atiende quien aprueba. */
  facilitatorId?: string
  /** Obligatorio si la asesoría es virtual. */
  virtualLink?: string
  reason?: string
}

/** QR de asistencia de una asesoría o capacitación aprobada (`GET /attendance/{request_id}/qr/`). */
export interface AttendanceQr {
  requestId: number
  token: string
  validFrom: string
  validUntil: string
}

/** Asistente que escaneó el QR. */
export interface AttendanceRecord {
  requestId: number
  fullName: string
  program: string
  semester: string
  createdAt: string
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
  statusLabel?: string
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

/** Recursos de apoyo que se pueden pedir con la reserva (`support_resources`). */
export type SupportResource = 'LAPTOP' | 'HDMI' | 'NETWORK_CABLE' | 'MOUSE' | 'MARKERS'

export interface ReservationPayload {
  spaceId: string
  date: string
  start: string
  end: string
  purpose: string
  attendees: number
  onBehalfOf?: string
  /** Recursos de apoyo (2.1.0). */
  supportResources?: SupportResource[]
  /** Novedades (`additional_requirements`, hasta 500 caracteres). */
  notes?: string
  /** «Tus datos» (2.1.0). */
  requester?: RequesterData
}

export type CellState = 'Disponible' | 'Reservado' | 'Bloqueado' | 'Cerrado'

export type BlockKind = 'Evento institucional' | 'Mantenimiento' | 'Cierre administrativo'

export interface SpaceBlock {
  id: string
  spaceId: string
  spaceName?: string
  from: string
  to: string
  /** Si se indican, el bloqueo solo cubre esa franja de cada día; si no, es de día completo. */
  startTime?: string
  endTime?: string
  /** Puede faltar en bloqueos creados fuera del portal. */
  kind?: BlockKind
  reason: string
}

/** Estado operativo de la tablet. Igual que el backend: Dañada (DAMAGED) y Dada de baja (RETIRED) son distintas. */
export type TabletStatus = 'Disponible' | 'Prestada' | 'En mantenimiento' | 'Dañada' | 'Dada de baja'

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
  /** Desde cuándo se ve en el portal (HU-04). Con fecha futura queda programado. */
  publishedAt?: string | null
  order: number
}

export type Tone = 'capacitaciones' | 'asesorias' | 'espacios' | 'tablets' | 'repositorio' | 'prestamo' | 'brand'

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

/** Servicio del portal tal como lo administra la Biblioteca (`/portal/manage/services/`, 2.1.0). */
export interface ManagedService {
  /** El backend lo identifica por el slug. */
  slug: string
  categoryId: string
  categoryName: string
  name: string
  summary: string
  description: string
  audience: string
  howTo: string
  schedule: string
  /** Ruta interna (p. ej. /espacios) o URL externa; vacía = atención presencial. */
  accessUrl: string
  requiresLogin: boolean
  /** false = no aparece en el portal. */
  published: boolean
  /** false = aparece deshabilitado («temporalmente no disponible»). */
  active: boolean
}
export interface ServiceCategoryOption {
  id: string
  name: string
  slug: string
}

/** Guía de la biblioteca (HU-29): escrita, con enlace o con un PDF. */
export interface LibraryGuide {
  id: string
  title: string
  description: string
  /** Texto de la guía escrita. */
  body: string
  link: string
  file: { url: string; name: string; size: number } | null
  /** '' = todas las sedes. */
  campus: Campus | ''
  published: boolean
  updatedAt: string
}
/** Lo que se guarda de una guía. `file`: PDF nuevo, null para quitarlo, undefined para no tocarlo. */
export type GuideDraft = Omit<LibraryGuide, 'id' | 'file' | 'updatedAt'> & { id?: string; file?: File | null }

/** Foto del carrusel de Inicio (#290). Máximo 5 publicadas, en orden. */
export interface HomePhoto {
  id: string
  /** URL de la imagen (o data URL en la demostración). */
  image: string
  /** Texto alternativo: lo lee el lector de pantalla. */
  description: string
  order: number
  published: boolean
}
/** `image`: data URL de una imagen nueva; vacía = no se cambia. */
export type HomePhotoDraft = Omit<HomePhoto, 'id' | 'order'> & { id?: string }

/** Permisos que se pueden dar por persona, además de los de su rol (`/users/{id}/permissions/`). */
export type ExtraPermission = 'portal.manage_content' | 'portal.manage_home_photos' | 'system_config.manage_parameters'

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
  /** Facultad del perfil (`department`); '' = todas. */
  faculty: string
  /** Sede, como la devuelve `by_campus`; '' = todas. */
  campus: '' | 'Valledupar' | 'Aguachica' | 'No informado'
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
  /** Usos por semestre: AAAA-1 (enero a junio) y AAAA-2 (julio a diciembre). */
  bySemester?: StatsPoint[]
  byUserType: StatsPoint[]
  byProgram: StatsPoint[]
  byStatus: StatsPoint[]
  byModality: StatsPoint[]
  /**
   * Campos propuestos al backend (HU-26). Mientras no lleguen, el portal cruza servicio × mes y servicio × facultad
   * con un resumen por servicio y deduce la facultad del programa.
   */
  /** Personas distintas que usaron los servicios en el periodo (`unique_users`). */
  uniqueUsers?: number
  /** Usos por facultad/dependencia del solicitante (`by_department`). */
  byDepartment?: StatsPoint[]
  /** Usos por mes de cada servicio (`by_service_month`), con la etiqueta de servicio de `byService` como clave. */
  byServiceMonth?: Record<string, StatsPoint[]>
  /** Usos por facultad/dependencia de cada servicio (`by_service_department`). */
  byServiceDepartment?: Record<string, StatsPoint[]>
  /** 2.1.0: sede, temática (tema de asesoría o línea de capacitación) y día de la semana. */
  byCampus?: StatsPoint[]
  byTopic?: StatsPoint[]
  byWeekday?: StatsPoint[]
  /** Horas promedio hasta la primera respuesta del personal, por servicio. */
  responseHours?: StatsPoint[]
  /** Préstamos de tablet devueltos y su duración. */
  tabletLoans?: { returned: number; averageHours: number | null; standardHours: number; upToStandard: number; underOneHour: number }
  /** Calificación promedio (1 a 5) de asesorías y capacitaciones, y cuántas se calificaron. */
  averageRating?: number | null
  rated?: number
  /** Asistentes registrados (QR o a mano). */
  attendees?: number
  attendeesByService?: StatsPoint[]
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
  /** Solo Koha: enlace del módulo del personal (null si no está configurado). */
  staffUrl?: string | null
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
  /** Días de anticipación para pedir un espacio, una asesoría o una capacitación (`min-notice-days`). */
  minNoticeDays: number
  /** Horas antes del servicio hasta las que se cancela o reprograma lo ya aprobado (`cancel-min-hours`). */
  minHoursToCancel: number
  /** Dirección de depósito del Repositorio Institucional (HU-11). Vacía = no configurada. */
  repositoryUrl: string
  /** Límites de asesorías, tablets y asistencia con QR. */
  limits: ServiceLimits
  /** Remitente, dirección de respuesta y firma de los correos automáticos (2.1.0). */
  email: EmailSettings
}

/** Parámetros del correo institucional: se aplican a todos los correos (que son de texto plano, sin logo). */
export interface EmailSettings {
  /** `email-sender-name`: nombre del remitente; la dirección es la del servidor de correo. */
  senderName: string
  /** `email-reply-to`: dirección a la que llegan las respuestas. Vacía = la del remitente. */
  replyTo: string
  /** `email-signature`: firma al final de cada correo. */
  signature: string
}

/** Valores que la administración puede cambiar (parámetros generales del backend). */
export interface ServiceLimits {
  /** `advisory-duration-minutes`: duración de una asesoría aprobada sin hora de fin. */
  advisoryDurationMinutes: number
  /** `advisory-max-group`: personas por asesoría. */
  advisoryMaxGroup: number
  /** `tablet-loan-hours`: duración por defecto de un préstamo de tablet. */
  tabletLoanHours: number
  /** `tablet-max-loan-hours`: duración máxima. */
  tabletMaxLoanHours: number
  /** `tablet-max-days-ahead`: días máximos de anticipación. */
  tabletMaxDaysAhead: number
  /** `tablet-pickup-minutes`: tiempo para recoger la tablet antes de que se cancele sola. */
  tabletPickupMinutes: number
  /** `attendance-qr-hours`: vigencia del QR desde el inicio de la sesión. */
  attendanceQrHours: number
}

export type NotificationKind = 'creada' | 'aprobada' | 'rechazada' | 'modificada' | 'cancelada' | 'finalizada' | 'fecha' | 'bloqueo' | 'recordatorio' | 'vencido'
/** "Sin correo": el evento no tenía plantilla activa; hay aviso en la campana pero no se envió correo. */
export type NotificationStatus = 'Enviada' | 'Pendiente' | 'Fallida' | 'Sin correo'

/** Notificación a un usuario (se envía por correo y se muestra en la campana). */
export interface AppNotification {
  id: string
  userId: string
  kind: NotificationKind
  title: string
  message: string
  createdAt: string // ISO
  read: boolean
  /** Estado del envío del correo electrónico. */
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
  statusLabel?: string
  id: string // radicado
  userId: string
  userName: string
  date: string // yyyy-MM-dd
  start: string
  end: string // hora límite de devolución
  status: LoanStatus
  createdAt: string
  tabletId?: string
  tabletCode?: string
  delivery?: { at: string; by: string; signature?: StaffSignature | null; accessories: string[]; condition: string; notes?: string }
  return?: { at: string; by: string; signature?: StaffSignature | null; condition: ReturnCondition; accessories: string[]; notes?: string }
  /** Se avisó al usuario y al responsable del vencimiento. */
  overdueNotified?: boolean
  /** Novedades registradas en el préstamo (bandeja del personal). */
  incidents?: { type: IncidentTypeCode; typeLabel: string; description: string }[]
}

/** Tipo de novedad de un préstamo (`incident_type` del backend). */
export type IncidentTypeCode = 'DAMAGE' | 'MISSING_ACCESSORY' | 'LATE_RETURN' | 'OVERDUE' | 'LOSS' | 'OTHER'

/** HU-24: novedad registrada en un préstamo de tablet (`GET /tablets/incidents/`). */
export interface TabletIncident {
  id: string
  /** Radicado del préstamo (TB-<id>). */
  loanId: string
  tabletCode?: string
  requesterName: string
  type: IncidentTypeCode
  typeLabel: string
  description: string
  /** Quién la registró; vacío = el sistema (p. ej. el vencimiento automático). */
  reportedBy?: string
  createdAt: string
}

/** Hora de inicio posible para un préstamo de la duración elegida (cada 30 minutos), con las tablets libres. */
export interface TabletSlot {
  start: string
  end: string
  available: number
}

/** Siguiente horario con tablets libres (respuesta 409 al pedir un préstamo). */
export interface TabletNextSlot extends TabletSlot {
  date: string
}

/** Tipo de usuario en la Universidad (el `user_type` del backend). Es distinto del rol en el portal. */
export type UserTypeName = 'Estudiante' | 'Docente' | 'Administrativo'

/**
 * Datos del registro (`POST /register/`): paso 1 para todos y paso 2 (académico) solo para estudiantes.
 * La cuenta queda activa de inmediato y sin rol.
 */
export interface RegistrationPayload {
  firstName: string
  lastName: string
  /** Cédula o código institucional (`institutional_id`). */
  institutionalId: string
  userType: UserTypeName
  email: string
  password: string
  phone: string
  faculty?: string
  program?: string
  semester?: string
  campus?: Campus
  /** Aceptó la política de tratamiento de datos personales (`accept_privacy`). */
  privacyAccepted: boolean
}
