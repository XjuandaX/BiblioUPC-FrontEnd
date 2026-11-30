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
  AppNotification,
  SlotSuggestion,
  Area,
  AdvisoryTopic,
  Appointment,
  AppointmentApproval,
  AppointmentPayload,
  AppointmentStatus,
  AttendanceQr,
  AttendanceRecord,
  CellState,
  ContentItem,
  ContentStatus,
  EmailTemplate,
  ExtraPermission,
  GuideDraft,
  HomePhoto,
  HomePhotoDraft,
  LibraryGuide,
  ManagedService,
  ServiceCategoryOption,
  GeneralSettings,
  Holiday,
  ProfilePatch,
  RegistrationPayload,
  RequesterData,
  Reservation,
  ReservationPayload,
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
  TabletSlot,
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
  /** `photo`: archivo nuevo (JPG, PNG o WEBP de hasta 5 MB) o null para quitarla. */
  updateProfile(userId: string, patch: ProfilePatch): Promise<User>
  /** Crea la cuenta con el correo institucional: queda activa de inmediato y sin rol. Después se inicia sesión. */
  register(payload: RegistrationPayload): Promise<void>
  /** Registra que el usuario acepta la versión vigente de la política de datos y devuelve el perfil. */
  acceptPrivacy(): Promise<User>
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
  lookup(search: string): Promise<{ id: string; name: string; email: string }[]>
  /** Todos los usuarios o, con `role`, solo quienes tienen ese rol del personal. */
  list(options?: { role?: StaffRole }): Promise<User[]>
  /** HU-07: búsqueda en el servidor por correo, identificación, nombres o apellidos, y filtro por rol. */
  listPage(query: PageQuery & { role?: StaffRole }): Promise<Page<User>>
  /** Permisos adicionales de una persona (novedades, fotos de Inicio y parámetros). */
  getExtraPermissions(userId: string): Promise<ExtraPermission[]>
  /** Reemplaza la lista; solo se dan a quien tiene al menos un rol (si no, 400). */
  setExtraPermissions(userId: string, permissions: ExtraPermission[]): Promise<ExtraPermission[]>
  /** HU-07: activa o desactiva una cuenta. La cuenta desactivada no puede iniciar sesión. */
  setActive(userId: string, active: boolean): Promise<User>
  /** Asigna rol y, para facilitadores, las áreas de gestión que puede administrar. */
  setRole(userId: string, role: Role, areas?: Area[]): Promise<User>
}

export interface IContentService {
  listServices(): Promise<ServiceInfo[]>
  /** Contenidos administrables (RF04). */
  listContents(): Promise<ContentItem[]>
  /** Solo contenidos publicados (lo que ve el portal público). */
  listPublished(): Promise<ContentItem[]>
  moveContent(id: string, direction: 'up' | 'down'): Promise<void>
  saveContent(item: Partial<ContentItem> & Pick<ContentItem, 'title'>): Promise<ContentItem>
  setContentStatus(id: string, status: ContentStatus): Promise<ContentItem>
  removeContent(id: string): Promise<void>
  /** Servicios del portal (permiso `portal.manage_content`). No se borran: se ocultan o se desactivan. */
  listManagedServices(): Promise<ManagedService[]>
  listServiceCategories(): Promise<ServiceCategoryOption[]>
  /** `originalSlug`: el slug con el que existe hoy (vacío = crear). */
  saveService(service: ManagedService, originalSlug?: string): Promise<ManagedService>
  /** Guías publicadas (sin sesión). */
  listGuides(): Promise<LibraryGuide[]>
  /** Todas las guías (permiso `portal.manage_content`). */
  listManagedGuides(): Promise<LibraryGuide[]>
  saveGuide(guide: GuideDraft): Promise<LibraryGuide>
  removeGuide(id: string): Promise<void>
  /** Fotos publicadas del carrusel de Inicio, en orden (sin sesión). */
  listHomePhotos(): Promise<HomePhoto[]>
  /** Todas las fotos (permiso `portal.manage_home_photos`). */
  listManagedHomePhotos(): Promise<HomePhoto[]>
  saveHomePhoto(photo: HomePhotoDraft): Promise<HomePhoto>
  removeHomePhoto(id: string): Promise<void>
  /** Nuevo orden: los ids de arriba a abajo. */
  reorderHomePhotos(ids: string[]): Promise<void>
  /** Página informativa publicada (p. ej. `condiciones-tablets`); null mientras siga en borrador (404). */
  getPage(slug: string): Promise<{ title: string; body: string } | null>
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
  /** Capacitaciones que pidió el usuario de la sesión (con su calificación). */
  listMine(): Promise<TrainingRequest[]>
  /** Quien la pidió la califica (1 a 5) una sola vez, cuando ya está Finalizada (2.1.0). */
  rate(id: string, data: { rating: number; comment?: string }): Promise<TrainingRequest>
}

/** Filtros de la bandeja de asesorías de la Biblioteca (`from`/`to`: fecha asignada, o la deseada si está pendiente). */
export interface AdvisoryInboxQuery extends PageQuery {
  status?: AppointmentStatus
  topicId?: string
  from?: string
  to?: string
}

/**
 * Asesorías (HU-13 a HU-15): el usuario pide una fecha y hora deseadas, la Biblioteca aprueba asignando la fecha
 * real (o rechaza) y el facilitador registra el resultado. Ya no hay jornadas ni franjas.
 */
export interface IAdvisoryService {
  listTopics(onlyActive?: boolean): Promise<AdvisoryTopic[]>
  /** Tabla de gestión: todos los temas, con búsqueda por nombre en el servidor. */
  listTopicsPage(query: PageQuery): Promise<Page<AdvisoryTopic>>
  saveTopic(topic: Partial<AdvisoryTopic> & Pick<AdvisoryTopic, 'name'>): Promise<AdvisoryTopic>
  /** Crea la solicitud (queda Pendiente hasta que la Biblioteca la apruebe con fecha). */
  request(payload: AppointmentPayload): Promise<Appointment>
  /** Solicitudes del usuario de la sesión. */
  listMine(): Promise<Appointment[]>
  /** Pendiente: en cualquier momento. Aprobada: hasta el plazo de `cancel-min-hours`. */
  cancelMine(id: string, reason?: string): Promise<Appointment>
  /** Cancela la solicitud y crea una nueva Pendiente con la nueva fecha deseada: devuelve la NUEVA. */
  reschedule(id: string, target: { date: string; time: string }): Promise<Appointment>
  /** Bandeja de la Biblioteca (permiso `advisories.manage_advisories`). */
  listInbox(query: AdvisoryInboxQuery): Promise<Page<Appointment>>
  /** Detalle con historial (bandeja). */
  getManaged(id: string): Promise<Appointment>
  approve(id: string, approval: AppointmentApproval): Promise<Appointment>
  reject(id: string, reason: string): Promise<Appointment>
  /** El personal cancela una solicitud pendiente o aprobada, en cualquier momento (motivo obligatorio). */
  cancelAsStaff(id: string, reason: string): Promise<Appointment>
  /** HU-15: asesorías aprobadas o registradas que atiende el usuario de la sesión, entre dos fechas. */
  listAgenda(from: string, to: string): Promise<Appointment[]>
  /** Detalle de una cita de la agenda (integrantes, necesidad, calificación). */
  getAgendaDetail(id: string): Promise<Appointment>
  /** Desde la hora de inicio; se puede corregir. El facilitador no califica. */
  record(id: string, data: { attended: boolean; result: string }): Promise<Appointment>
  /** Quien la pidió la califica (1 a 5) una sola vez, cuando está Completada y asistió. */
  rate(id: string, data: { rating: number; comment?: string }): Promise<Appointment>
}

/** Asistencia con QR en asesorías y capacitaciones. `requestId` es el de la solicitud, no el del módulo. */
export interface IAttendanceService {
  registerPerson(requestId: number, userId: string): Promise<void>
  /** Token que el portal dibuja como QR (facilitador de la asesoría o personal que gestiona el servicio). */
  getQr(requestId: number): Promise<AttendanceQr>
  list(requestId: number): Promise<AttendanceRecord[]>
  /** El asistente registra su asistencia con el contenido del QR. `created: false` = ya estaba registrado. */
  scan(token: string): Promise<{ record: AttendanceRecord; created: boolean }>
}

export type ReservationDecision =
  | { action: 'aprobar' }
  | { action: 'rechazar'; reason: string }
  | { action: 'cancelar'; reason: string }
  | { action: 'modificar'; patch: Partial<Pick<Reservation, 'date' | 'start' | 'end'>>; reason: string }

export interface BlockPreview {
  affected: Reservation[]
}

/** Error del backend al reservar un espacio (`error_code`). */
export type ReservationErrorCode = 'TOO_SOON' | 'USER_TYPE_NOT_ALLOWED' | 'SCHEDULE_CONFLICT' | 'SPACE_INACTIVE' | 'PAST_DATE' | 'OUT_OF_SCHEDULE'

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
  /** HU-22: horas de inicio del día (cada 30 min) para un préstamo de `hours` horas, con las tablets libres. */
  availability(date: string, hours: number): Promise<{ slots: TabletSlot[]; total?: number }>
  /**
   * Reserva un préstamo de `hours` horas. La tablet concreta se asigna al entregarla. Si no hay tablets libres lanza
   * `NoTabletsAvailable` con los siguientes horarios libres.
   */
  requestLoan(userId: string, payload: { date: string; start: string; hours: number; requester?: RequesterData }): Promise<TabletLoan>
  /** Lista los préstamos y, al consultarlos, revisa cuáles están vencidos y avisa (HU-24). */
  getManagedLoan(id: string): Promise<TabletLoan>
  listLoans(filter?: { userId?: string }): Promise<TabletLoan[]>
  /** HU-23: bandeja del personal; el servidor pagina, busca (radicado, usuario o código de tablet) y filtra. */
  listLoansPage(query: LoanPageQuery): Promise<Page<TabletLoan>>
  /** El solicitante cancela su préstamo antes de la franja. */
  cancelLoan(id: string, reason?: string): Promise<TabletLoan>
  /** El personal cancela un préstamo reservado (motivo obligatorio). */
  cancelLoanAsStaff(id: string, reason: string): Promise<TabletLoan>
  /** `tabletCode` es el código interno de la tablet que se entrega (del escáner o escrito). */
  registerDelivery(id: string, data: { tabletCode: string; accessories: string[]; condition: string; notes?: string; by: string }): Promise<TabletLoan>
  registerReturn(id: string, data: { condition: ReturnCondition; accessories: string[]; notes?: string; by: string }): Promise<TabletLoan>
  /** HU-24: novedades de los préstamos (daños, accesorios faltantes, vencimientos…), con filtros del backend. */
  listIncidents(filter?: { type?: IncidentTypeCode; from?: string; to?: string }): Promise<TabletIncident[]>
}

export interface IStatisticsService {
  getReport(filters: StatsFilters): Promise<StatsReport>
  exportReport(filters: StatsFilters, format: 'xlsx' | 'csv' | 'pdf'): Promise<StatsExport>
}

export interface ISettingsService {
  rules(): Promise<{ min_notice_days: number; cancel_min_hours: number; tablet_loan_hours: number; tablet_max_loan_hours: number; tablet_max_days_ahead: number; tablet_pickup_minutes: number }>
  get(): Promise<GeneralSettings>
  save(settings: GeneralSettings): Promise<GeneralSettings>
  /** Festivos registrados entre dos fechas, ambas incluidas (lectura pública). */
  listHolidays(from: string, to: string): Promise<Holiday[]>
  /** Registra un festivo (permiso `system_config.manage_parameters`); falla si ya hay uno en esa fecha. */
  addHoliday(holiday: Omit<Holiday, 'id'>): Promise<Holiday>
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
  attendance: IAttendanceService
  spaces: ISpacesService
  tablets: ITabletsService
  statistics: IStatisticsService
  settings: ISettingsService
  notifications: INotificationsService
}

/** No hay tablets libres en la hora pedida (409): trae las siguientes horas con tablets libres. */
export class NoTabletsAvailable extends Error {
  constructor(
    message: string,
    public nextSlots: import('@/types').TabletNextSlot[],
  ) {
    super(message)
  }
}

export type { RequestStatus }
