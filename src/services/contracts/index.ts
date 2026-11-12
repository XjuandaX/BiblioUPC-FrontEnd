/**
 * CONTRATOS DE SERVICIO
 *
 * Cada interfaz describe lo que la interfaz de usuario necesita del backend.
 * Hoy las implementa `services/mock`; cuando exista la API real, se crea la
 * implementación en `services/api` y se cambia UNA línea en `services/index.ts`.
 * Las páginas y componentes no deben cambiar.
 */
import type {
  ActivityEntry,
  ActivityItem,
  AppNotification,
  SlotSuggestion,
  Area,
  AdvisorySlot,
  AdvisoryTopic,
  Appointment,
  AppointmentPayload,
  CellState,
  ContentItem,
  ContentStatus,
  EmailTemplate,
  GeneralSettings,
  RegistrationPayload,
  RegistrationRequest,
  Reservation,
  ReservationPayload,
  ManagedResource,
  ResourceCategory,
  ResourceResult,
  RequestStatus,
  RepositoryStatus,
  Role,
  SelfArchiveInfo,
  ServiceInfo,
  ServiceRequest,
  ServiceRequestDetail,
  Space,
  SpaceBlock,
  StatsExport,
  StatsFilters,
  StatsReport,
  Tablet,
  TabletStatus,
  TabletAvailability,
  TabletLoan,
  TabletIncident,
  IncidentTypeCode,
  LoanStatus,
  ReturnCondition,
  TrainingLine,
  TrainingRequest,
  TrainingRequestPayload,
  User,
} from '@/types'

export interface IAuthService {
  /** Sesión de demostración. La implementación real usará la autenticación institucional. */
  /** Inicio de sesión con correo y contraseña. Lanza Error con el mensaje a mostrar al usuario. */
  signIn(email: string, password: string): Promise<User>
  /** Recupera la sesión guardada al recargar la página (null si no hay). */
  restoreSession(): Promise<User | null>
  signInDemo(role: Role): Promise<User | null>
  signOut(): Promise<void>
  updateProfile(userId: string, patch: Partial<Pick<User, 'phone' | 'program' | 'faculty' | 'semester' | 'photo'>>): Promise<User>
  /** Crea la cuenta. Estudiantes: activa de inmediato (`pending: false`); docentes y administrativos: queda pendiente de aprobación. */
  register(payload: RegistrationPayload): Promise<{ pending: boolean }>
}

/** Una página de un listado que pagina y busca en el servidor. */
export interface PageQuery {
  page: number
  pageSize: number
  search?: string
}
export interface Page<T> {
  items: T[]
  count: number
}

/** Roles del personal: el servidor filtra los usuarios por ellos (`GET /users/?role=<code>`). */
export type StaffRole = Extract<Role, 'administrador' | 'facilitador' | 'gestor_espacios'>

export interface IUsersService {
  /** Todos los usuarios o, con `role`, solo quienes tienen ese rol del personal. */
  list(options?: { role?: StaffRole }): Promise<User[]>
  /** HU-07: búsqueda en el servidor por correo, identificación, nombres o apellidos, y filtro por rol. */
  listPage(query: PageQuery & { role?: StaffRole }): Promise<Page<User>>
  /** HU-07: activa o desactiva una cuenta. La cuenta desactivada no puede iniciar sesión. */
  setActive(userId: string, active: boolean): Promise<User>
  /** Solicitudes de cuenta de docentes y administrativos. */
  listRegistrationRequests(): Promise<RegistrationRequest[]>
  /** Aprobar habilita el ingreso con el correo y la contraseña registrados; rechazar exige un motivo. */
  decideRegistration(id: string, approve: boolean, reason?: string): Promise<void>
  /** Asigna rol y, para facilitadores, las áreas de gestión que puede administrar. */
  setRole(userId: string, role: Role, areas?: Area[]): Promise<User>
}

export interface IContentService {
  listServices(): Promise<ServiceInfo[]>
  /** Recursos académicos publicados (HU-03), con su categoría. */
  listResources(): Promise<ResourceResult[]>
  /** Gestión de recursos académicos (permiso `portal.manage_resources`). */
  listResourceCategories(): Promise<ResourceCategory[]>
  saveResourceCategory(item: Partial<ResourceCategory> & Pick<ResourceCategory, 'name'>): Promise<ResourceCategory>
  removeResourceCategory(id: string): Promise<void>
  listManagedResources(): Promise<ManagedResource[]>
  saveResource(item: Partial<ManagedResource> & Pick<ManagedResource, 'name' | 'categoryId' | 'url'>): Promise<ManagedResource>
  removeResource(id: string): Promise<void>
  /** Todas las actividades (próximas y realizadas). */
  listActivities(): Promise<ActivityItem[]>
  saveActivity(item: Partial<ActivityItem> & Pick<ActivityItem, 'title'>): Promise<ActivityItem>
  removeActivity(id: string): Promise<void>
  /** Contenidos administrables (RF04). */
  listContents(): Promise<ContentItem[]>
  /** Solo contenidos publicados (lo que ve el portal público). */
  listPublished(): Promise<ContentItem[]>
  moveContent(id: string, direction: 'up' | 'down'): Promise<void>
  saveContent(item: Partial<ContentItem> & Pick<ContentItem, 'title'>): Promise<ContentItem>
  setContentStatus(id: string, status: ContentStatus): Promise<ContentItem>
  removeContent(id: string): Promise<void>
  /** Guía de autoarchivo y URL de depósito del Repositorio Institucional (HU-11). */
  getSelfArchive(): Promise<SelfArchiveInfo>
  getRepositoryStatus(): Promise<RepositoryStatus>
  /** URL del catálogo OPAC de Koha y si responde en este momento (HU-02). */
  getKohaStatus(): Promise<RepositoryStatus>
}

export interface IRequestsService {
  listForUser(userId: string): Promise<ServiceRequest[]>
  /** Datos propios del servicio e historial de estados (HU-08, CA2). */
  getDetail(request: ServiceRequest): Promise<ServiceRequestDetail>
  /** `reason` es obligatorio para cancelar una capacitación. */
  cancel(id: string, reason?: string): Promise<ServiceRequest>
  /** Últimos cambios de estado de las solicitudes del usuario («Mi actividad»). */
  listActivity(): Promise<ActivityEntry[]>
}

/** La operación necesita una confirmación explícita (p. ej. desactivar una línea con solicitudes activas). */
export class ConfirmationRequired extends Error {
  constructor(
    message: string,
    public count: number,
  ) {
    super(message)
  }
}

export type TrainingDecision =
  | { action: 'aprobar' }
  | { action: 'rechazar'; reason: string }
  | { action: 'proponer-fecha'; date: string; time: string; reason?: string }
  | { action: 'asignar'; assigneeId: string }
  | { action: 'realizada'; result: string; participants: number }
  | { action: 'cancelar'; reason: string }

export interface ITrainingService {
  listLines(onlyActive?: boolean): Promise<TrainingLine[]>
  saveLine(line: Partial<TrainingLine> & Pick<TrainingLine, 'name'>): Promise<TrainingLine>
  /** Lanza ConfirmationRequired si la línea tiene solicitudes activas y `confirm` no es true (HU-09, CA3). */
  setLineActive(id: string, active: boolean, confirm?: boolean): Promise<TrainingLine>
  submitRequest(userId: string, payload: TrainingRequestPayload): Promise<TrainingRequest>
  listRequests(): Promise<TrainingRequest[]>
  /** Solicitud completa con su historial (bandeja del personal). */
  getRequest(id: string): Promise<TrainingRequest>
  decide(id: string, decision: TrainingDecision): Promise<TrainingRequest>
  /** El solicitante acepta o rechaza la nueva fecha propuesta (HU-12, CA4). */
  answerProposal(id: string, accept: boolean): Promise<void>
  /** Personal que puede quedar como responsable de una capacitación. */
  listResponsibles(): Promise<User[]>
}

export interface IAdvisoryService {
  listTopics(onlyActive?: boolean): Promise<AdvisoryTopic[]>
  /** Tabla de gestión: todos los temas, con búsqueda por nombre en el servidor. */
  listTopicsPage(query: PageQuery): Promise<Page<AdvisoryTopic>>
  saveTopic(topic: Partial<AdvisoryTopic> & Pick<AdvisoryTopic, 'name'>): Promise<AdvisoryTopic>
  /** Franjas de lunes a sábado de la semana que inicia en `weekStart` (yyyy-MM-dd). */
  getSlots(topicId: string, weekStart: string): Promise<AdvisorySlot[]>
  /** Estado por día del mes (yyyy-MM): Disponible si queda al menos una franja libre. */
  getMonth(topicId: string, month: string): Promise<Record<string, CellState>>
  book(userId: string, payload: AppointmentPayload): Promise<Appointment>
  /** `agenda: true` = citas que atiende el personal (las del facilitador indicado o, para el administrador, todas). */
  listAppointments(filter?: { facilitatorId?: string; userId?: string; agenda?: boolean }): Promise<Appointment[]>
  /** HU-15: citas de la agenda entre dos fechas (ambas incluidas), para el calendario. */
  listAgenda(from: string, to: string, facilitatorId?: string): Promise<Appointment[]>
  /** HU-15: el personal cambia la fecha y hora de una cita a otra franja libre del mismo tema y avisa al solicitante. */
  rescheduleAsStaff(id: string, target: { date: string; time: string }, reason?: string): Promise<Appointment>
  /** HU-15: el personal rechaza (anula) una cita agendada con un motivo; se avisa al solicitante. */
  rejectAppointment(id: string, reason: string): Promise<Appointment>
  recordResult(id: string, result: string): Promise<Appointment>
  /** El solicitante no se presentó a la cita. */
  markNoShow(id: string, note?: string): Promise<Appointment>
  /** Cancelación por el usuario (respeta el tiempo mínimo configurado en Parámetros generales). */
  cancelAppointment(id: string): Promise<Appointment>
  reschedule(id: string, target: { date: string; time: string }): Promise<Appointment>
}

export type ReservationDecision =
  | { action: 'aprobar' }
  | { action: 'rechazar'; reason: string }
  | { action: 'cancelar'; reason: string }
  | { action: 'modificar'; patch: Partial<Pick<Reservation, 'date' | 'start' | 'end'>>; reason: string }

export interface BlockPreview {
  affected: Reservation[]
}

export interface ISpacesService {
  list(): Promise<Space[]>
  save(space: Partial<Space> & Pick<Space, 'name'>): Promise<Space>
  /** Elimina un espacio; falla si tiene reservas o bloqueos (en ese caso se debe pasar a Inactivo). */
  remove(id: string): Promise<void>
  /** Disponibilidad pública: nunca incluye datos del solicitante. */
  getWeek(spaceId: string, weekStart: string): Promise<Record<string, Record<string, CellState>>>
  getMonth(spaceId: string, month: string): Promise<Record<string, CellState>>
  listReservations(filter?: { userId?: string }): Promise<Reservation[]>
  /** Reserva con su historial completo de estados (bandeja del personal, HU-19). */
  getReservation(id: string): Promise<Reservation>
  /** El solicitante cancela su propia reserva (pendiente o aprobada, antes de la hora de inicio). */
  cancelOwn(id: string, reason?: string): Promise<Reservation>
  createReservation(requesterId: string, payload: ReservationPayload): Promise<Reservation>
  decide(id: string, decision: ReservationDecision, by: string): Promise<Reservation>
  listBlocks(): Promise<SpaceBlock[]>
  previewBlock(block: Omit<SpaceBlock, 'id'>): Promise<BlockPreview>
  createBlock(block: Omit<SpaceBlock, 'id'>, cancelAffected: boolean): Promise<SpaceBlock>
  /** HU-20: quita el bloqueo con un motivo; las reservas que canceló al crearse no se restauran. */
  removeBlock(id: string, reason: string): Promise<void>
  /** Próximas franjas libres a partir de `date` (para ofrecer horarios alternativos). */
  suggestAlternatives(spaceId: string, date: string, limit?: number): Promise<SlotSuggestion[]>
}

export interface INotificationsService {
  listForUser(userId: string): Promise<AppNotification[]>
  markRead(id: string): Promise<void>
  markAllRead(userId: string): Promise<void>
}

export interface LoanPageQuery extends PageQuery {
  /** Estados que se incluyen (todos si se omite). */
  status?: LoanStatus[]
  /** true = solo préstamos con novedades (vencimiento, daño, accesorio faltante, devolución tardía…). */
  hasIncident?: boolean
}

export interface ITabletsService {
  list(): Promise<Tablet[]>
  save(tablet: Partial<Tablet> & Pick<Tablet, 'code'>): Promise<Tablet>
  setStatus(id: string, status: TabletStatus): Promise<Tablet>
  /** Equipos libres en una franja (HU-22). */
  availability(date: string, start: string, end: string): Promise<TabletAvailability>
  requestLoan(userId: string, payload: { date: string; start: string; end: string }): Promise<TabletLoan>
  /** Lista los préstamos y, al consultarlos, revisa cuáles están vencidos y avisa (HU-24). */
  listLoans(filter?: { userId?: string }): Promise<TabletLoan[]>
  /** HU-23: bandeja del personal; el servidor pagina, busca (radicado, usuario o código de tablet) y filtra. */
  listLoansPage(query: LoanPageQuery): Promise<Page<TabletLoan>>
  /** El solicitante cancela su préstamo antes de la franja. */
  cancelLoan(id: string, reason?: string): Promise<TabletLoan>
  /** El personal cancela un préstamo reservado (motivo obligatorio). */
  cancelLoanAsStaff(id: string, reason: string): Promise<TabletLoan>
  registerDelivery(id: string, data: { tabletId: string; accessories: string[]; condition: string; notes?: string; by: string }): Promise<TabletLoan>
  registerReturn(id: string, data: { condition: ReturnCondition; accessories: string[]; notes?: string; by: string }): Promise<TabletLoan>
  /** HU-24: novedades de los préstamos (daños, accesorios faltantes, vencimientos…), con filtros del backend. */
  listIncidents(filter?: { type?: IncidentTypeCode; from?: string; to?: string }): Promise<TabletIncident[]>
}

export interface IStatisticsService {
  getReport(filters: StatsFilters): Promise<StatsReport>
  exportReport(filters: StatsFilters, format: 'xlsx' | 'csv'): Promise<StatsExport>
}

export interface ISettingsService {
  get(): Promise<GeneralSettings>
  save(settings: GeneralSettings): Promise<GeneralSettings>
  /** Plantillas de los correos automáticos (HU-28). */
  listTemplates(): Promise<EmailTemplate[]>
  /** Búsqueda en el servidor por nombre, asunto, cuerpo, evento o servicio. */
  listTemplatesPage(query: PageQuery): Promise<Page<EmailTemplate>>
  saveTemplate(item: Partial<EmailTemplate> & Pick<EmailTemplate, 'name' | 'event' | 'service' | 'subject' | 'body'>): Promise<EmailTemplate>
  removeTemplate(id: string): Promise<void>
}

export interface Services {
  auth: IAuthService
  users: IUsersService
  content: IContentService
  requests: IRequestsService
  training: ITrainingService
  advisory: IAdvisoryService
  spaces: ISpacesService
  tablets: ITabletsService
  statistics: IStatisticsService
  settings: ISettingsService
  notifications: INotificationsService
}

export type { RequestStatus }
