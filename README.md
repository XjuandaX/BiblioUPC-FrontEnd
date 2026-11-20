# Biblioteca UPC — Frontend

Portal integrado de servicios de la Biblioteca (Biblioteca) de la Universidad Popular del Cesar.
**Avance de frontend** (incluye las correcciones del Sprint 4 y los cambios de noviembre de 2026 por las respuestas de la bibliotecóloga), conectado al backend (Django) en lo que este ya expone; el resto usa datos de demostración.

## Ejecutar

```bash
npm install
npm run dev       # con backend (usa .env.development → http://localhost:8000/api/v1)
npm run dev:mock  # sin backend: todo con datos de demostración
npm run build     # compila y verifica tipos
```

### Con el backend (2.0.1)

> Los cambios de noviembre de 2026 (registro, asesorías por aprobación, QR de asistencia, tablets por horas…) necesitan el backend 2.0.0 (`main`, 0dfcded) o posterior. La calificación por el usuario y el QR desde la agenda del facilitador necesitan la 2.0.1 (`develop`, 74c3a37, PR #25).

1. Clonar el backend fuera de OneDrive: `git clone https://github.com/LibniT/BackEnd-Biblioteca.git C:\dev\BackEnd-Biblioteca-main` (rama `main`), crear su `.env` (`copy .env.example .env`) y levantarlo con Docker Desktop abierto: `docker compose up --build -d` → http://localhost:8000/api/docs/. Para actualizarlo: `git pull` y otra vez `docker compose up --build -d` (las migraciones se aplican solas; el servicio `jobs` corre las tareas periódicas cada 15 minutos).
2. Cargar datos: `docker compose exec web python manage.py loaddata portal_services fixtures/advisories_demo.json fixtures/tablets_demo.json` (usuarios demo con contraseña `Demo1234!`, solo uso local: `admin.demo@`, `facilitador.demo@`, `estudiante.demo@` y `prestamos.demo@unicesar.edu.co`).
3. (Opcional) superusuario para el admin de Django: `docker compose exec web python manage.py createsuperuser`.
4. `npm run dev` e iniciar sesión. Las **líneas de formación** se crean desde el portal (Administración → Líneas de formación).
5. Para HU-11: publicar el contenido `autoarchivo` (Administración → Contenidos) y escribir la URL del repositorio en Parámetros generales.

**Modo mixto:** con API real: login y sesión, perfil, servicios, catálogo Koha, contenidos, recursos (consulta y gestión), usuarios y roles, parámetros generales y plantillas de correo, **capacitaciones** (líneas, solicitud, gestión con nueva fecha, responsable y cierre), **autoarchivo** (guía y estado del repositorio), **asesorías**, **espacios**, **tablets**, **"Mis solicitudes"** unificado con detalle e historial, y **estadísticas** con exportación a Excel, CSV y PDF. También el **registro** con el correo institucional, la **política de datos** y la **asistencia con QR**. La campana de notificaciones también es real. Con datos de ejemplo: solo las actividades de la Biblioteca (el backend no tiene ese módulo). Ver las tablas de estado más abajo.

## Stack

Vite · React 19 · TypeScript · React Router · Tailwind CSS 4 · TanStack Query · react-hook-form + zod · Recharts · date-fns · lucide-react.

## Demo por roles

Usa el selector **“Demo: …”** de la barra superior (o `/login`) para cambiar de rol: **Visitante, Comunidad universitaria, Facilitador, Gestor de espacios y Administración de la biblioteca**.
Los datos son ficticios y viven en memoria: se reinician al recargar.

**Esquema de roles** (plan de roles del backend): el personal tiene tres roles y la comunidad ninguno.

| Rol | Código en el backend | Qué gestiona en el portal |
|---|---|---|
| Administración de la biblioteca | `administrador` | Todo, incluido el préstamo de tablets. Es una sola persona y **no se asigna desde la app** (comando `set_library_admin <correo>` del backend). |
| Facilitador | `facilitador` | Su agenda de asesorías y la bandeja de solicitudes de capacitación (todas). |
| Gestor de espacios | `gestor_espacios` | Catálogo de espacios, reservas y bloqueos. |
| Comunidad (estudiantes, docentes y administrativos) | — (sin rol) | Pide servicios y consulta Mis solicitudes, Mis reservas y Notificaciones. |

En Usuarios y permisos → Cambiar rol solo se asignan **Facilitador** y **Gestor de espacios**. Mientras el backend no publique la migración de roles, `roleMapping.ts` traduce los nombres anteriores: «Administrador» → administrador, «Personal autorizado» → facilitador, «Personal de espacios» → gestor de espacios; «Responsable de préstamos» y «Usuario» ya no dan rol y se muestran como «(anterior)» para reemplazarlos.

## Estructura

```
src/
  config/      externalLinks.ts (Koha, repositorio y redes sociales), roles.ts, navigation.ts, schedule.ts, upecito.ts
  types/       modelos de datos (contrato con el backend)
  services/
    contracts/ interfaces que la UI necesita (ISpacesService, …)
    mock/      implementación con datos en memoria
    api/       implementación real (modo mixto) — ver README interno
    index.ts   ÚNICO lugar que elige mock o api
  mocks/       datos de demostración, separados de los componentes
  context/     AuthContext (sesión demo por rol)
  hooks/       useData (claves de caché y mutaciones con avisos)
  components/  ui/ · layout/ · calendar/ · domain/ · upecito/ (asistente de ayuda y datos curiosos)
  pages/       public/ · user/ · facilitator/ · library/ · admin/
  routes/      router.tsx y ProtectedRoute (guardas por rol)
```

## Conectar el backend

1. Implementar cada interfaz de `src/services/contracts/index.ts` en `src/services/api/`.
2. En `src/services/index.ts` exportar la implementación API en lugar de `mockImplementation`.
3. Reemplazar `AuthContext`/`services.auth` por la autenticación institucional y retirar `RoleSwitcher`.

Las páginas no deben cambiar. La disponibilidad pública de espacios **nunca** incluye datos del solicitante.

## Pendientes conocidos

- Fotografías oficiales: exportar desde Figma (el logo ya es el oficial; las fotos son marcadores).
- Requisitos fuera de este alcance (RF05, RF06 completo, RF11, RF22–RF25, RF27–RF28) no están implementados.

---

## Estado de conexión con el backend por sprint

Cada fila es una funcionalidad (o "variable") del sistema. **Importancia** (1 a 5): **5** = esencial para el proyecto · **1** = opcional / mínima.

**Estados:** ✅ Conectada (usa la API real) · 🟡 Parcial (algo conectado, algo no) · ❌ No conectada (usa datos de demostración).

> Los contratos de cada servicio están en `src/services/contracts/index.ts`; la conexión real vive en `src/services/api/` (modo mixto: lo que no está allí sale de `src/services/mock/`). Para conectar un módulo basta con implementar su servicio en `src/services/api/` y registrarlo en `src/services/api/index.ts`.

### Sprint 1 — Portal, autenticación y configuración base (HU-01 a HU-07 y HU-28)

| Funcionalidad | Estado | Descripción | Razón (si no está completa) | Qué hacer para lograrla | Imp. |
|---|---|---|---|---|---|
| Inicio de sesión y sesión (HU-05) | ✅ | Login con correo y contraseña (`POST /token/`), renovación automática del token y cierre de sesión. | La contraseña es local del backend: aún no se usa la cuenta institucional real. | **Back:** integrar el proveedor institucional (SSO/LDAP) y crear el usuario en el primer ingreso. **Front:** cambiar el formulario por la redirección al proveedor. | 5 |
| Permisos del usuario (`/me/access/`) | ✅ | Roles y permisos de la sesión, traducidos a rol + áreas del frontend (`roleMapping.ts`) con el **esquema de tres roles** (administrador, facilitador, gestor de espacios). Cada área se confirma con su permiso: Capacitaciones con `trainings.manage_requests`, Espacios con `spaces.manage_reservations` y el catálogo con `spaces.manage_spaces`. Acepta el rol por `code` o por nombre (nuevo o anterior). | El backend aún no tiene `Role.code` ni la migración de roles: hoy el Facilitador no tiene `trainings.manage_requests` y el Personal de espacios no tiene `spaces.manage_spaces`. | **Back:** pasos 1 a 5 del plan de roles (code, migración, `set_library_admin`, validar el facilitador de la jornada). | 5 |
| Registro de cuentas | ✅ | Formulario en dos pasos (`/registro`, `POST /register/`): nombres, apellidos, **número de documento** (`institutional_id`), vinculación (estudiante, docente o administrativo), correo `@unicesar.edu.co`, contraseña y celular; los estudiantes además facultad, programa y semestre. Todos aceptan la **política de tratamiento de datos** (`accept_privacy`). La cuenta queda **activa y sin rol** y el portal inicia sesión de una vez. Se retiraron el carné y la bandeja «Solicitudes de cuenta» (ya no hay aprobación). | — | — | 4 |
| Política de datos | ✅ | Si `GET /me/` trae `privacy_acceptance_required: true` (cuentas anteriores al registro o cambio de versión de la política), se muestra la política y no se puede seguir sin aceptarla (`POST /me/privacy-acceptance/`) o cerrar sesión (`components/domain/PrivacyGate.tsx`). | El texto de la política es de ejemplo. | **Biblioteca:** texto oficial. | 4 |
| Perfil del usuario (HU-06) | ✅ | Lee y edita teléfono (celular de 10 dígitos que empieza por 3), facultad, programa y semestre (`GET/PATCH /me/`); a los administrativos solo se les pide el teléfono. Facultad y programa son listas encadenadas (`config/academics.ts`); la facultad se guarda en `department`. Ya no existe la pantalla de primer ingreso: esos datos se piden al registrarse. | No existen sede, correo de respaldo ni foto de perfil: sede y correo se retiraron; la foto se guarda solo en el navegador. | **Back:** `avatar` si se quiere persistir la foto. | 3 |
| Usuarios y roles (HU-07) | ✅ | Listar usuarios (paginación de 10, búsqueda en el servidor por nombre, correo o identificación y **filtro por rol en el servidor**, `GET /users/?role=<code>`), **cambiar el rol de los trabajadores** a Facilitador o Gestor de espacios, o dejarlos sin rol (`/users/`, `/roles/`, `/users/<id>/roles/`), y **activar o desactivar cuentas** (`PATCH /users/<id>/`). El administrador no se asigna ni se quita desde aquí. Con el esquema anterior del backend, al facilitador se le suma «Personal autorizado» para que vea la bandeja de capacitaciones. | «Sin rol (comunidad)» no es un rol del backend: ese filtro y las tarjetas de conteo usan la lista completa. Necesita el backend con `?role=` (rama `develop`, aún no en `main`): sin él, el filtro por rol devuelve a todos. | **Back:** publicar `develop` en `main`; conteos por rol (opcional). | 5 |
| Servicios del portal (HU-01) | ✅ | Tarjetas desde `GET /portal/services/` con su detalle (`/portal/services/<slug>/`): público, forma de solicitud y horario. Respeta `is_available` (deshabilitado) y `requires_authentication` (pide iniciar sesión). Sin servicios publicados se muestra un aviso, no ejemplos. **Capacitaciones** llega del backend como cualquier otro servicio (categoría `capacitaciones`, `access_url` `/capacitaciones`). | El nombre de tablets es el del backend ("Préstamo Virtualteca"); su etiqueta dice "Préstamo de tablets". En una base ya cargada, Capacitaciones hay que crearla desde el admin de Django (o repetir `loaddata portal_services`, que sobrescribe los textos editados). | **Biblioteca:** confirmar los nombres oficiales y los textos marcados `[PENDIENTE]`. | 4 |
| Catálogo Koha (HU-02) | ✅ | URL y disponibilidad del OPAC desde `GET /portal/koha-opac/` (Recursos y tarjeta de Inicio); aviso y "Verificar de nuevo" si no responde. El botón **«Koha (personal)»** del menú de gestión usa `staff_url` y solo aparece cuando el backend lo trae. | El enlace del pie de página es fijo (`config/externalLinks.ts`, también respaldo si el backend no responde). `staff_url` llega en `null` hasta que se configure. | **Back/DevOps:** configurar la URL de Koha para el personal. | 3 |
| Recursos académicos (HU-03) | ✅ | Lista por categoría (`GET /portal/resources/`), sin buscador (se retiró junto con el del Inicio); sin recursos se muestra un aviso, no ejemplos. **Gestión** en Administración → Recursos académicos (`/portal/manage/resource-categories/` y `/portal/manage/resources/`). | El backend no clasifica por tipo (libro, artículo, tesis): esos filtros se retiraron. | — | 4 |
| Contenidos del portal (HU-04) | ✅ | Crear, editar, publicar, ocultar, reordenar y eliminar (`/portal/manage/contents/`); avisos publicados en la portada. **Publicación programada** con `published_at`: lo publicado con fecha futura se marca "Programado" y no aparece en el portal hasta esa fecha. | El backend no tiene "ubicación en el portal" ni imagen adjunta. El tipo "Servicio" se guarda como "Página". | **Back:** campos `location`, `image`. **Front:** incluirlos en el formulario y el mapeo. | 4 |
| Parámetros generales (HU-28) | ✅ | Periodos, festivos (con **sincronización automática de los festivos de Colombia**, ver la fila siguiente), horarios, **anticipación mínima en días** (`min-notice-days`, común a espacios, asesorías y capacitaciones), **plazo para cancelar o reprogramar lo aprobado** (`cancel-min-hours`, 24 h) y los **límites**: duración de la asesoría, personas por asesoría, horas por defecto y máximas del préstamo de tablet, días de anticipación de la tablet, minutos para recogerla y vigencia del QR (`/config/parameters/`). **Plantillas de correo** con búsqueda y paginación en el servidor (`/notifications/templates/`). | Los formularios de la comunidad no leen estos parámetros (la ruta es de administración): muestran el mensaje de error del backend, que usa el valor vigente. | — | 4 |
| Festivos de Colombia (Nager.Date) | ✅ | Los festivos nacionales de hoy a un año se toman de [Nager.Date](https://date.nager.at) (`GET https://date.nager.at/api/v3/PublicHolidays/<año>/CO`, pública, sin clave) y se registran en el backend los que le falten (`GET /config/holidays/?from=&to=` y `POST /config/holidays/`). Se vuelve a sincronizar **al día siguiente de cada festivo** (o cuando un festivo del año siguiente entra en la ventana de un año), en segundo plano, cuando entra una sesión con `system_config.manage_parameters`; con la pestaña abierta se revisa cada hora. En Parámetros generales se ve la última y la próxima revisión, con un botón «Sincronizar ahora». | Corre en el navegador del administrador (escribir festivos exige ese permiso): si nadie con el permiso entra, se pone al día en el siguiente ingreso. Compara por fecha: no toca los festivos o eventos cargados a mano ni borra nada; un festivo nacional que se quite volverá en la siguiente sincronización. La fecha de la próxima revisión se guarda en el navegador. | **Back (opcional):** un comando programado que haga lo mismo en el servidor, sin depender del ingreso del administrador. | 5 |
| Actividades de la Biblioteca (portal y gestión) | ❌ | Próximas actividades, historial y gestión. | No existe el módulo en el backend. | **Back:** modelo `Activity` (título, fecha, hora, lugar, descripción, resumen), endpoints público y de gestión, y rol. **Front:** `api/contentService` (listActivities/saveActivity/removeActivity). | 3 |

### Sprint 2 — Espacios, reservas y notificaciones (HU-16 a HU-20 y HU-27)

Backend nuevo (carpeta `BACKEND NUEVO`): espacios y reservas ya tienen endpoints; las notificaciones del backend son **por correo** (no hay bandeja dentro del portal).

| Funcionalidad | Estado | Descripción | Razón (si no está completa) | Qué hacer para lograrla | Imp. |
|---|---|---|---|---|---|
| Catálogo de espacios + foto (HU-16) | ✅ | Operación → Espacios → Catálogo. Crear, editar (nombre, tipo, ubicación, descripción de 12 a 300 caracteres, capacidad máxima, apertura, cierre, estado y foto) y eliminar con confirmación (`/spaces/manage/`, `…/status/`, `…/schedules/`, `DELETE /spaces/manage/<id>/`). Apertura y cierre se guardan como horarios del espacio. La lista de espacios pide `/spaces/manage/` solo si la sesión tiene `spaces.manage_spaces` (si no, va directo a `/spaces/`, sin el 403 en la consola). | Tipo y ubicación se envían como códigos (`kind`, `location`) y se muestran con `*_display`. Un espacio con reservas o bloqueos no se puede eliminar (se pasa a Inactivo). | — | 4 |
| Disponibilidad semanal y mensual (HU-17) | ✅ | Calendario público desde `GET /spaces/<id>/availability/` (semana y mes), traducido a las franjas de 2 h del portal. Los días que ya pasaron y las franjas de hoy que ya empezaron se muestran como no disponibles (el backend respondería `PAST_DATE`). | — | — | 5 |
| Solicitud de reserva y alternativas (HU-18) | ✅ | `POST /spaces/reservations/`. **Solo docentes y administrativos reservan**: a los estudiantes se les oculta el botón (403 `USER_TYPE_NOT_ALLOWED`). La capacidad es **informativa** (ya no limita) y **toda reserva queda Pendiente** (se retiró la etiqueta de aprobación automática). Se pide con la anticipación de `min-notice-days` (400 `TOO_SOON`). Las alternativas solo se ofrecen ante `SCHEDULE_CONFLICT`; los demás errores muestran el mensaje del backend. | — | — | 5 |
| Mis reservas | ✅ | Reservas del usuario desde `/me/requests/?service=SPACE_RESERVATION` (con su detalle e historial) y cancelación propia (`POST /spaces/reservations/<request_id>/cancel/`): una pendiente, antes del inicio; una aprobada, hasta 24 h antes. | — | — | 4 |
| Gestión interna de reservas (HU-19) | ✅ | Bandeja (`/spaces/manage/reservations/`), aprobar, rechazar, cancelar, modificar y crear a nombre de terceros. Al abrir una reserva se consulta su historial completo (`/spaces/manage/reservations/<id>/`). | — | — | 5 |
| Bloqueos institucionales (HU-20) | ✅ | Crear bloqueos por días completos o por **bloque** (mañana 8–12 o tarde 2–6 p. m.) (`POST /spaces/blocks/`) con aviso de reservas afectadas (se calcula sin crear nada), listar los vigentes (`GET /spaces/blocks/?date_from=hoy`) y quitarlos con motivo (`POST /spaces/blocks/<id>/cancel/`). Las reservas canceladas al crear el bloqueo no se restauran. | El backend no guarda el tipo de bloqueo: el portal lo escribe al inicio del motivo ("Mantenimiento: …"). | **Back:** campo `kind` en el bloqueo si se quiere separar del motivo. | 4 |
| Notificaciones (campana) (HU-27) | ✅ | Campana y página de notificaciones desde `/notifications/me/`, con el **estado del correo** (Enviada, Pendiente, Fallida o Sin correo), enlace a la sección de cada servicio y marcar una o todas como leídas. Un evento sin plantilla activa deja un aviso genérico "Sin correo". | — | — | 3 |

### Sprint 3 — Asesorías y préstamo de tablets (HU-13, 14, 15, 21, 22, 23 y 24)

Desde noviembre de 2026 las asesorías ya no tienen jornadas ni franjas: son una **solicitud que aprueba la bibliotecóloga** asignando la fecha. Las tablets se prestan **por horas**.

| Funcionalidad | Estado | Descripción | Razón (si no está completa) | Qué hacer para lograrla | Imp. |
|---|---|---|---|---|---|
| Temas de asesoría (HU-13) | ✅ | Administración → Solicitudes de asesoría → Temas (`/advisories/manage/topics/`): nombre, descripción y activo. Se retiraron las jornadas, los bloques, los cupos, la vigencia y las excepciones (el backend eliminó `/advisories/manage/schedules/`). | — | — | 5 |
| Solicitud de asesoría (HU-14) | ✅ | `/asesorias`: tema, modalidad (presencial o virtual), **fecha y hora deseadas** (cada 30 min dentro del horario), necesidad, nivel de formación, facultad, programa y semestre (del perfil), asignatura, número de personas con el nombre de cada integrante, celular y aceptación de términos (`POST /advisories/appointments/`). Queda **Pendiente**. Anticipación, día hábil, horario, periodo y máximo de personas los valida el backend y su mensaje se muestra tal cual. | — | — | 5 |
| Cancelar y reprogramar asesoría (HU-14) | ✅ | Desde «Mis solicitudes»: cancelar (`…/cancel/`, motivo opcional; la aprobada hasta 24 h antes) y **reprogramar** con nueva fecha y hora deseadas (`…/reschedule/`), que cancela la solicitud y crea **otra Pendiente**: el portal muestra y selecciona el radicado nuevo. **Calificar** (2.0.1): cuando la asesoría está finalizada, el usuario asistió y aún no calificó, el botón «Calificar» abre 1 a 5 estrellas y un comentario opcional (`POST /advisories/appointments/<id>/rate/`, una sola vez); después se ve «Tu calificación». | — | — | 4 |
| Bandeja de asesorías (bibliotecóloga) | ✅ | Administración → Solicitudes de asesoría (`/advisories/manage/appointments/`, permiso `advisories.manage_advisories`): filtros por estado, tema y fechas, búsqueda en el servidor, detalle con historial y datos del solicitante, **aprobar** con fecha, hora de inicio y (opcionales) hora de fin, facilitador y enlace (obligatorio si es virtual), **rechazar** y **cancelar** con motivo, y **QR de asistencia**. | — | — | 5 |
| Agenda de asesorías (HU-15) | ✅ | Calendario semanal y mensual con las asesorías **aprobadas que atiende** el usuario (`/advisories/agenda/`) y lista con filtros. El detalle muestra modalidad, enlace virtual, grupo, integrantes, programa, semestre y asignatura, y registra la asistencia o la inasistencia con sus notas, desde la hora de inicio y con opción de corregir (`…/record/`, solo `attended` y `result`: **el facilitador no califica**). Muestra, solo para lectura, la calificación que dio el usuario. Con el `request_id` de la agenda (2.0.1) el facilitador muestra el **QR de asistencia**. | — | — | 4 |
| Asistencia con QR (asesorías y capacitaciones) | ✅ | El personal abre «QR de asistencia» en una asesoría o capacitación aprobada (`GET /attendance/<request_id>/qr/`); el portal dibuja el QR (librería `qrcode`) con la URL `/asistencia?token=…`. Al escanearla, el asistente inicia sesión y su asistencia se registra sola (`POST /attendance/`, 201 o 200 si ya estaba). La lista de asistentes se actualiza cada 15 s (`GET /attendance/<request_id>/`). | — | — | 4 |
| Inventario de tablets (HU-21) | ✅ | `/tablets/manage/`: crear, editar y cambiar estado: Disponible, En mantenimiento, **Dañada** o **Dada de baja** (igual que el backend). "Prestada" se deduce de los préstamos en curso y no se elige a mano. Solo administrador. | — | — | 4 |
| Disponibilidad y solicitud de tablets (HU-22) | ✅ | Préstamo **por horas**: fecha, duración (1 a 4 h, por defecto 3) y hora de inicio cada 30 min con las tablets libres (`GET /tablets/availability/?date=…&hours=…`); `POST /tablets/loans/` con `hours`. Si no hay tablets (409) se ofrecen las 3 siguientes horas libres (`next_slots`). La tablet **se asigna al recogerla** y, si no se recoge a tiempo, el préstamo se cancela solo. En la página pública `/tablets`, el resumen del inventario solo lo ve el personal de tablets; la comunidad con sesión ve las tablets libres de hoy (`/tablets/availability/`) y el visitante, una invitación a iniciar sesión (ese endpoint pide sesión). | — | — | 4 |
| Entrega y devolución (HU-23) | ✅ | `.../deliver/` **con el código interno de la tablet** (`tablet`, p. ej. `TAB-01`): se escanea del código de barras o se escribe (con sugerencias de las tablets disponibles). `.../return/` con estado del equipo, accesorios y observaciones. | — | — | 4 |
| Préstamos vencidos y novedades (HU-24) | ✅ | Los vencidos llegan con estado `OVERDUE` (comando `check_overdue_loans`, que el servicio `jobs` corre cada 15 minutos). **Pantalla de novedades** (Tablets → Novedades, `/tablets/incidents/`) con filtros por tipo y fechas, búsqueda y paginación. | En producción hay que programar el comando. | **Back/DevOps:** programar el comando en el servidor. | 3 |
| Bandeja de préstamos (gestión) | ✅ | Pestañas Por entregar, En préstamo, Vencidos e incidencias, Historial y Todos, con búsqueda por radicado, usuario o código de tablet. **El servidor pagina, busca y filtra** (`useServerPage` sobre `GET /tablets/manage/loans/` con `status=PENDING,APPROVED`, `search` y `has_incident=true`); los contadores de las pestañas y las tarjetas piden solo el total (`page_size=1`). «Vencidos e incidencias» son los préstamos con alguna novedad registrada (vencimiento, daño, accesorio faltante, devolución tardía) y muestra cada una. | Una devolución «Con novedad» que el backend no registra como novedad (estado con detalles menores, a tiempo y sin daño) queda solo en Historial. Necesita el backend de `develop` (aún no en `main`). | **Back:** publicar `develop` en `main`. | 3 |
| Cancelar préstamo de tablet | ✅ | El usuario cancela su préstamo reservado desde "Mis solicitudes" (`/tablets/loans/<id>/cancel/`); el personal, desde Préstamos con motivo (`/tablets/manage/loans/<id>/cancel/`). | — | — | 3 |

### Otras funcionalidades (historias de sprints anteriores o transversales)

| Funcionalidad | Estado | Descripción | Razón | Qué hacer para lograrla | Imp. |
|---|---|---|---|---|---|
| Mis solicitudes de capacitación | ✅ | Incluidas en "Mis solicitudes" unificado (ver Iteración 4). | — | — | 4 |
| Pie de página | ✅ | Enlaces de servicios y recursos, iconos de **Facebook, Instagram y YouTube** de la Universidad (abren la red en una pestaña nueva; `socialLinks` en `config/externalLinks.ts`) y "Universidad Popular del Cesar" con "© 2026" debajo. | Las URL de las redes están fijas en el código. | **Back (opcional):** parámetros `social-facebook`, `social-instagram` y `social-youtube` si la Biblioteca quiere editarlas. | 2 |
| Temas de asesoría y plantillas (búsqueda) | ✅ | Paginación y búsqueda en el servidor. Plantillas en el orden del servidor (evento, servicio). | La búsqueda de temas solo mira el nombre (ya no el facilitador ni la descripción). | **Back:** sumar `description` y el nombre del facilitador a la búsqueda de `/advisories/manage/topics/`. | 2 |
| Upecito (ayuda y datos curiosos) | ✅ | Asistente de ayuda en el portal y datos curiosos en Estadísticas (aporte del equipo de front). Los datos curiosos salen del mismo resumen de estadísticas. | Los textos de ayuda están en `config/upecito.ts`. | — | 2 |

### Iteración 4 — Capacitaciones, seguimiento, estadísticas y Release 1.0 (HU-08 a HU-12, HU-25, HU-26)

Backend Release 1.0 (carpeta `BACKEND NUEVO 3`).

| Funcionalidad | Estado | Descripción | Razón (si no está completa) | Qué hacer para lograrla | Imp. |
|---|---|---|---|---|---|
| Líneas de formación — consulta (HU-09) | ✅ | Líneas activas en el formulario y en Capacitaciones (`GET /trainings/lines/`, pública). | — | — | 5 |
| Líneas de formación — gestión (HU-09) | ✅ | Crear, editar, activar y desactivar (`/trainings/lines/manage/`). Nombre único sin importar mayúsculas (CA2). Si la línea tiene solicitudes activas se pide confirmación (409 → `?confirm=true`, CA3). | El backend no tiene duración ni modalidad por línea: se retiraron del formulario. | — | 4 |
| Solicitar capacitación (HU-10) | ✅ | `POST /trainings/requests/` con el id real de la línea; los errores de día hábil y anticipación muestran la fecha sugerida. La pueden pedir **estudiantes, docentes y administrativos**; al administrativo se le pide su dependencia o equipo en lugar del grupo o asignatura. | — | — | 5 |
| Guía de autoarchivo (HU-11) | ✅ | Página pública `/autoarchivo` (`/portal/self-archive/`) con el estado del repositorio (`/repository-status/`). Enlaces desde Recursos, Capacitaciones y el pie de página. La URL se edita en Parámetros generales (`repository-url`). | El texto de la guía y la URL los define la Biblioteca. | **Biblioteca:** publicar el contenido `autoarchivo` y escribir la URL. | 4 |
| Gestión de solicitudes de capacitación (HU-12) | ✅ | Bandeja (`/trainings/requests/manage/`), detalle con historial, aprobar, rechazar (motivo), proponer fecha y hora, asignar responsable (`/requests/manage/responsibles/`), registrar resultado y participantes (cierre) y cancelar. | — | — | 5 |
| Respuesta a la nueva fecha (HU-12, CA4) | ✅ | En "Mis solicitudes" el usuario acepta o rechaza la fecha propuesta (`accept-date` / `decline-date`). | — | — | 4 |
| Mis solicitudes unificado (HU-08) | ✅ | Una sola lista de todos los servicios (`GET /me/requests/`) con el estado real del backend, detalle del servicio e historial (`/me/requests/<id>/`). Cancela capacitaciones (con motivo), asesorías, reservas de espacio y préstamos de tablet reservados. | — | — | 5 |
| Mi actividad | ✅ | Últimos cambios de estado de las solicitudes del usuario en "Mi información" (`/me/activity/`). | — | — | 3 |
| Registro estadístico (HU-25) | ✅ | Lo hace el backend al crear y al cambiar de estado cada solicitud; el portal lo consulta en Estadísticas. | Solicitudes anteriores al Release: `python manage.py backfill_usage` (una vez). | — | 4 |
| Estadísticas (HU-26) | 🟡 | Indicadores (total, promedio mensual y mes pico, servicio y facultad con más usos, tasas de finalización y de cancelación, uso por estudiantes), dona de participación por servicio, usos por mes apilados por servicio, **usos por semestre** (`by_semester`: AAAA-1 enero a junio, AAAA-2 julio a diciembre), mapa de calor facultad × servicio, donas por tipo de usuario y modalidad, barras por estado y programas, datos curiosos de Upecito; filtros, tabla de datos y exportación a **Excel, CSV y PDF** (`/statistics/summary/` y `/statistics/export/?format=pdf`). Solo administrador. **Ya lee** `unique_users`, `by_department`, `by_service_month` y `by_service_department` si el resumen los trae. | Hoy el backend no entrega esos cuatro campos: los cruces se arman con un resumen por servicio (5 peticiones), la facultad se deduce del programa y no hay usuarios únicos. | **Back:** agregar esos cuatro campos al resumen (formato en el documento de correcciones). | 4 |

---

## Datos de demostración existentes

**Meta del proyecto:** que al finalizar el desarrollo **no exista ningún dato de demostración**: todo debe venir del backend y poder gestionarse desde la aplicación.

Todos los datos de demostración viven **en memoria** (`src/services/mock/db.ts`) y se reinician al recargar la página. Con `npm run dev` (modo API) solo se usan en lo que el backend aún no tiene; con `npm run dev:mock` se usan en todo.

### Datos de ejemplo (src/mocks)

| Dato | Archivo | Qué contiene | Dónde se ve | Se reemplaza con |
|---|---|---|---|---|
| Usuarios | `mocks/users.ts` | Usuarios ficticios: estudiantes, 3 facilitadores, 1 gestor de espacios, 1 administrador, 1 de primer ingreso, y el usuario demo por rol. | Selector "Demo", chips del login (solo modo mock), listas de solicitantes, citas y reservas. | `/users/`, `/me/` (usuarios reales). |
| Servicios del portal | `mocks/services.ts` | 4 tarjetas (capacitaciones, asesorías, espacios, tablets). | Inicio y Servicios (solo modo mock). | (**Ya conectado**: en modo API sin servicios se muestra un aviso.) |
| Recursos académicos | `mocks/resources.ts` | 2 categorías y 4 recursos "(ejemplo)". | Recursos y su gestión (solo modo mock). | (**Ya conectado**: en modo API sin recursos se muestra un aviso.) |
| Actividades | `mocks/activities.ts` | 4 próximas + 4 realizadas + 12 generadas, con lugares y resúmenes ficticios. | Inicio, Actividades, Mi cuenta, gestión de actividades. | Módulo de actividades del backend. |
| Contenidos | `mocks/contents.ts` y `exampleContents` en `ContentsAdminPage.tsx` | 6 contenidos (modo mock) y 3 filas ilustrativas cuando la lista está vacía. | Gestión de contenidos. | `/portal/manage/contents/` (ya conectado). |
| Líneas y solicitudes de capacitación | `mocks/training.ts` | 5 líneas (4 activas) y 6 solicitudes. | Capacitaciones y gestión (solo modo mock). | (**Ya conectado**: en modo API ya no se usa.) |
| Asesorías | `mocks/advisories.ts` | 4 temas y 12 solicitudes (pendientes, aprobadas, completadas, inasistencia, rechazada y cancelada). | Asesorías, bandeja, agenda del facilitador. | Módulo de asesorías. (**Ya conectado**: en modo API ya no se usa.) |
| Espacios y reservas | `mocks/spaces.ts` | 2 salas, 7 reservas, 1 bloqueo y la lista de propósitos. | Espacios, reservas, bloqueos, gestión. | Módulo de espacios. (**Ya conectado**: en modo API ya no se usa.) |
| Tablets y préstamos | `mocks/tablets.ts`, `mocks/tabletLoans.ts` | 14 equipos ficticios (códigos `TAB-DEMO-###`) y 5 préstamos (uno vencido, uno por entregar, devueltos con y sin novedad). | Tablets, solicitud, entrega/devolución, vencidos. | Módulo de tablets. (**Ya conectado**: en modo API ya no se usa.) |
| Solicitudes del usuario | `mocks/requests.ts` | 6 solicitudes del estudiante demo. | Mis solicitudes (solo modo mock). | (**Ya conectado**: `GET /me/requests/`.) |
| Notificaciones | `mocks/notifications.ts` | 2 notificaciones del estudiante demo (el resto se genera al operar). | Campana y Notificaciones. | Módulo de notificaciones. |
| Parámetros | `mocks/settings.ts` | Periodos, festivos, horarios y 5 plantillas de correo de ejemplo; en modo API el tiempo mínimo para cancelar se guarda solo en la sesión. | Parámetros generales. | `/config/...` y `/notifications/templates/` (ya conectados). |
| Estadísticas | `mocks/statistics.ts` | Cifras generadas por fórmula según los filtros. | Estadísticas y gráfica del panel principal (solo modo mock). | (**Ya conectado**.) |
| Guía de autoarchivo | `mocks/resources.ts` (`mockSelfArchiveGuide`) | Texto de ejemplo de la guía. | `/autoarchivo` (solo modo mock). | (**Ya conectado**: contenido `autoarchivo` del backend.) |

### Datos y textos de demostración incrustados en el código

| Dato | Dónde | Qué es | Se reemplaza con |
|---|---|---|---|
| Fotografía de portada | `public/hero.jpg` | Foto del campus (de un medio de prensa; falta confirmar su uso). | Imagen oficial de la Universidad. |
| Fotografías de espacios | `components/domain/SpaceCard.tsx` | Marcador (degradado + ícono) cuando el espacio no tiene foto. | Fotos subidas por el administrador. |
| Texto de la política de datos | `pages/public/RegisterPage.tsx`, `components/domain/PrivacyGate.tsx` | Párrafo de ejemplo de la política de tratamiento de datos y del reglamento. | Texto oficial de la Universidad. |
| Condiciones de uso de tablets | `pages/public/TabletsPage.tsx`, `pages/user/TabletRequestPage.tsx` | Reglas de ejemplo (uso en campus, devolución el mismo día…). | Contenido administrable / parámetros. |
| Datos de contacto y redes sociales | `components/layout/Footer.tsx`, `config/externalLinks.ts` | "Datos de contacto: por definir con la Biblioteca" y las URL de Facebook, Instagram y YouTube, fijas en el código. | Datos oficiales (contenido administrable) y parámetros del backend (opcional). |
| Facultades y programas | `config/academics.ts` | Lista real, pero fija en el código. | Catálogo del backend (administrable). |
| Lugares de actividades | `config/activities.ts` | Lista real, pero fija en el código. | Catálogo de lugares del backend. |
| Horario de oficina | `config/schedule.ts` | L–V 8–12 y 14–18, sáb 8–12, fijo en el código (no sale de Parámetros generales). | Parámetros generales del backend. |
| Roles y áreas de gestión | `config/roles.ts`, `services/api/roleMapping.ts` | Tres roles del personal: facilitador (asesorías + capacitaciones), gestor de espacios (espacios) y administrador (todo, incluidas las tablets). Los nombres anteriores del backend se traducen al rol nuevo. "Actividades" no existe en el backend. | `Role.code` del backend (plan de roles). |
| Usuario demo y selector de rol | `components/layout/RoleSwitcher.tsx`, `pages/public/LoginPage.tsx` | Solo existen en modo mock. | Desaparecen con la autenticación real. |

---

## Caché de datos y datos de muestra (modo API)

- **Caché en memoria** (`src/services/queryClient.ts`): los datos se consideran frescos 5 minutos y se conservan 10 sin uso; sin refetch al volver a la pestaña y un solo reintento (nunca ante errores 4xx). Las acciones (`useAction`) invalidan solo las consultas afectadas. Al cerrar sesión o cambiar de cuenta se cancela y vacía toda la caché (`AuthContext`). Nada se guarda en el navegador.
- **Datos de muestra en gestión** (`src/services/api/fallback.ts`): mientras el backend no tenga inventario de tablets o préstamos, esos listados se completan con información de muestra en memoria. Los usuarios nunca se completan con muestras: el backend rechaza a quien no exista o no tenga el rol, así que los selectores de personas solo ofrecen cuentas reales. No se persiste y las operaciones sobre ella se resuelven localmente. Cuando el backend devuelve datos reales, no interviene. 
