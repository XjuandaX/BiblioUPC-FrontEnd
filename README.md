# Biblioteca UPC — Frontend

Portal integrado de servicios de la Biblioteca (Biblioteca) de la Universidad Popular del Cesar.
**Avance de frontend** (incluye las correcciones del Sprint 4, parte 4/4), conectado al backend (Django) en lo que este ya expone; el resto usa datos de demostración.

## Ejecutar

```bash
npm install
npm run dev       # con backend (usa .env.development → http://localhost:8000/api/v1)
npm run dev:mock  # sin backend: todo con datos de demostración
npm run build     # compila y verifica tipos
```

### Con el backend (1.1.0)
1. Clonar el backend fuera de OneDrive: `git clone https://github.com/LibniT/BackEnd-Biblioteca.git C:\dev\BackEnd-Biblioteca-main` (rama `main`), crear su `.env` (`copy .env.example .env`) y levantarlo con Docker Desktop abierto: `docker compose up --build -d` → http://localhost:8000/api/docs/. Para actualizarlo: `git pull` y otra vez `docker compose up --build -d` (las migraciones se aplican solas; el servicio `jobs` corre las tareas periódicas cada 15 minutos).
2. Cargar datos: `docker compose exec web python manage.py loaddata portal_services fixtures/advisories_demo.json fixtures/tablets_demo.json` (usuarios demo con contraseña `Demo1234!`, solo uso local: `admin.demo@`, `facilitador.demo@`, `estudiante.demo@` y `prestamos.demo@unicesar.edu.co`).
3. (Opcional) superusuario para el admin de Django: `docker compose exec web python manage.py createsuperuser`.
4. `npm run dev` e iniciar sesión. Las **líneas de formación** se crean desde el portal (Administración → Líneas de formación).
5. Para HU-11: publicar el contenido `autoarchivo` (Administración → Contenidos) y escribir la URL del repositorio en Parámetros generales.

**Modo mixto:** con API real: login y sesión, perfil, servicios, catálogo Koha, contenidos, recursos (consulta y gestión), usuarios y roles, parámetros generales y plantillas de correo, **capacitaciones** (líneas, solicitud, gestión con nueva fecha, responsable y cierre), **autoarchivo** (guía y estado del repositorio), **asesorías**, **espacios**, **tablets**, **"Mis solicitudes"** unificado con detalle e historial, y **estadísticas** con exportación a Excel/CSV. La campana de notificaciones también es real. Con datos de ejemplo: solo las actividades de la Biblioteca (el backend no tiene ese módulo). Ver las tablas de estado más abajo.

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
| Registro de cuentas | 🟡 | Formulario en dos pasos (`/registro`): cuenta (nombres, apellidos, cargo, correo `@unicesar.edu.co`, contraseña, celular que empieza por 3) y, para estudiantes, datos académicos + **imagen del carné estudiantil**. Todos aceptan el **reglamento** (el acuerdo que antes estaba en "Completa tu perfil", formulario que se eliminó). Toda cuenta queda pendiente y el administrador la acepta o rechaza en Usuarios y permisos → Solicitudes de cuenta, donde ve el carné. | El backend no tiene registro ni solicitudes de cuenta: en modo API se muestra un aviso. Funciona completo en modo demo. | **Back:** `POST /auth/register/` (multipart con `student_card` y `terms_accepted`), `GET /users/registration-requests/`, `POST …/<id>/approve/` y `…/reject/` (detalle en el documento de correcciones, Parte 3). | 4 |
| Perfil del usuario (HU-06) | ✅ | Lee y edita teléfono (celular de 10 dígitos que empieza por 3), facultad, programa y semestre (`GET/PATCH /me/`); a los administrativos solo se les pide el teléfono. Facultad y programa son listas encadenadas (`config/academics.ts`); la facultad se guarda en `department`. Ya no existe la pantalla de primer ingreso: esos datos se piden al registrarse. | No existen sede, correo de respaldo ni foto de perfil: sede y correo se retiraron; la foto se guarda solo en el navegador. | **Back:** `avatar` si se quiere persistir la foto. | 3 |
| Usuarios y roles (HU-07) | ✅ | Listar usuarios (paginación de 10, búsqueda en el servidor por nombre, correo o identificación y **filtro por rol en el servidor**, `GET /users/?role=<code>`), **cambiar el rol de los trabajadores** a Facilitador o Gestor de espacios, o dejarlos sin rol (`/users/`, `/roles/`, `/users/<id>/roles/`), y **activar o desactivar cuentas** (`PATCH /users/<id>/`). El administrador no se asigna ni se quita desde aquí. Con el esquema anterior del backend, al facilitador se le suma «Personal autorizado» para que vea la bandeja de capacitaciones. | «Sin rol (comunidad)» no es un rol del backend: ese filtro y las tarjetas de conteo usan la lista completa. Necesita el backend con `?role=` (rama `develop`, aún no en `main`): sin él, el filtro por rol devuelve a todos. | **Back:** publicar `develop` en `main`; conteos por rol (opcional). | 5 |
| Servicios del portal (HU-01) | ✅ | Tarjetas desde `GET /portal/services/` con su detalle (`/portal/services/<slug>/`): público, forma de solicitud y horario. Respeta `is_available` (deshabilitado) y `requires_authentication` (pide iniciar sesión). Sin servicios publicados se muestra un aviso, no ejemplos. **Capacitaciones** llega del backend como cualquier otro servicio (categoría `capacitaciones`, `access_url` `/capacitaciones`). | El nombre de tablets es el del backend ("Préstamo Virtualteca"); su etiqueta dice "Préstamo de tablets". En una base ya cargada, Capacitaciones hay que crearla desde el admin de Django (o repetir `loaddata portal_services`, que sobrescribe los textos editados). | **Biblioteca:** confirmar los nombres oficiales y los textos marcados `[PENDIENTE]`. | 4 |
| Catálogo Koha (HU-02) | ✅ | URL y disponibilidad del OPAC desde `GET /portal/koha-opac/` (Recursos y tarjeta de Inicio); aviso y "Verificar de nuevo" si no responde. | El enlace del pie de página es fijo (`config/externalLinks.ts`, también respaldo si el backend no responde). | — | 3 |
| Recursos académicos (HU-03) | ✅ | Lista por categoría (`GET /portal/resources/`), sin buscador (se retiró junto con el del Inicio); sin recursos se muestra un aviso, no ejemplos. **Gestión** en Administración → Recursos académicos (`/portal/manage/resource-categories/` y `/portal/manage/resources/`). | El backend no clasifica por tipo (libro, artículo, tesis): esos filtros se retiraron. | — | 4 |
| Contenidos del portal (HU-04) | ✅ | Crear, editar, publicar, ocultar, reordenar y eliminar (`/portal/manage/contents/`); avisos publicados en la portada. **Publicación programada** con `published_at`: lo publicado con fecha futura se marca "Programado" y no aparece en el portal hasta esa fecha. | El backend no tiene "ubicación en el portal" ni imagen adjunta. El tipo "Servicio" se guarda como "Página". | **Back:** campos `location`, `image`. **Front:** incluirlos en el formulario y el mapeo. | 4 |
| Parámetros generales (HU-28) | ✅ | Periodos, festivos, horarios, anticipación mínima para solicitar, **tiempo mínimo para cancelar asesorías** (parámetro `cancel-min-hours`) (`/config/...`) y **plantillas de correo** con búsqueda y paginación en el servidor (`/notifications/templates/`, variables `{first_name}`). | Las reservas de espacios y los préstamos de tablets se pueden cancelar hasta la hora de inicio. | — | 4 |
| Actividades de la Biblioteca (portal y gestión) | ❌ | Próximas actividades, historial y gestión. | No existe el módulo en el backend. | **Back:** modelo `Activity` (título, fecha, hora, lugar, descripción, resumen), endpoints público y de gestión, y rol. **Front:** `api/contentService` (listActivities/saveActivity/removeActivity). | 3 |

### Sprint 2 — Espacios, reservas y notificaciones (HU-16 a HU-20 y HU-27)

Backend nuevo (carpeta `BACKEND NUEVO`): espacios y reservas ya tienen endpoints; las notificaciones del backend son **por correo** (no hay bandeja dentro del portal).

| Funcionalidad | Estado | Descripción | Razón (si no está completa) | Qué hacer para lograrla | Imp. |
|---|---|---|---|---|---|
| Catálogo de espacios + foto (HU-16) | ✅ | Operación → Espacios → Catálogo. Crear, editar (nombre, tipo, ubicación, descripción de 12 a 300 caracteres, capacidad máxima, apertura, cierre, estado y foto) y eliminar con confirmación (`/spaces/manage/`, `…/status/`, `…/schedules/`, `DELETE /spaces/manage/<id>/`). Apertura y cierre se guardan como horarios del espacio. | Tipo y ubicación se envían como códigos (`kind`, `location`) y se muestran con `*_display`. Un espacio con reservas o bloqueos no se puede eliminar (se pasa a Inactivo). | — | 4 |
| Disponibilidad semanal y mensual (HU-17) | ✅ | Calendario público desde `GET /spaces/<id>/availability/` (semana y mes), traducido a las franjas de 2 h del portal. | — | — | 5 |
| Solicitud de reserva y alternativas (HU-18) | ✅ | `POST /spaces/reservations/`; las alternativas se calculan con la disponibilidad real. Los errores de capacidad y choque llegan con mensaje claro. | — | — | 5 |
| Mis reservas | ✅ | Reservas del usuario desde `/me/requests/?service=SPACE_RESERVATION` (con su detalle e historial) y cancelación propia (`POST /spaces/reservations/<request_id>/cancel/`, hasta la hora de inicio). | — | — | 4 |
| Gestión interna de reservas (HU-19) | ✅ | Bandeja (`/spaces/manage/reservations/`), aprobar, rechazar, cancelar, modificar y crear a nombre de terceros. Al abrir una reserva se consulta su historial completo (`/spaces/manage/reservations/<id>/`). | — | — | 5 |
| Bloqueos institucionales (HU-20) | ✅ | Crear bloqueos por días completos o por **bloque** (mañana 8–12 o tarde 2–6 p. m.) (`POST /spaces/blocks/`) con aviso de reservas afectadas (se calcula sin crear nada), listar los vigentes (`GET /spaces/blocks/?date_from=hoy`) y quitarlos con motivo (`POST /spaces/blocks/<id>/cancel/`). Las reservas canceladas al crear el bloqueo no se restauran. | El backend no guarda el tipo de bloqueo: el portal lo escribe al inicio del motivo ("Mantenimiento: …"). | **Back:** campo `kind` en el bloqueo si se quiere separar del motivo. | 4 |
| Notificaciones (campana) (HU-27) | ✅ | Campana y página de notificaciones desde `/notifications/me/`, con el **estado del correo** (Enviada, Pendiente, Fallida o Sin correo), enlace a la sección de cada servicio y marcar una o todas como leídas. Un evento sin plantilla activa deja un aviso genérico "Sin correo". | — | — | 3 |

### Sprint 3 — Asesorías y préstamo de tablets (HU-13, 14, 15, 21, 22, 23 y 24)

Backend nuevo: asesorías y tablets tienen endpoints completos (salvo cancelar un préstamo de tablet).

| Funcionalidad | Estado | Descripción | Razón (si no está completa) | Qué hacer para lograrla | Imp. |
|---|---|---|---|---|---|
| Temas y jornadas de asesoría (HU-13) | ✅ | Temas (`/advisories/manage/topics/`) y jornadas configuradas **por bloques**: mañana (8–12) y tarde (2–6 p. m.) por día, con facilitador, cupos, modalidad, vigencia y excepciones. Cada bloque activo es una jornada del backend. El selector de facilitador solo ofrece cuentas con el rol `facilitador` (`GET /users/?role=facilitador`), que es lo que el backend acepta. Un tema sin jornadas se muestra como "Sin jornadas configuradas". | Solo se sincronizan excepciones de día completo. | — | 5 |
| Disponibilidad y agendamiento (HU-14) | ✅ | Franjas (`GET /advisories/topics/<id>/slots/`) y agendar (`POST /advisories/appointments/`). | El backend solo devuelve franjas con cupo: una franja llena aparece como "No disponible" y no como "Ocupado". La facultad no se guarda en el backend. | **Back:** devolver también franjas llenas y guardar facultad (documento de correcciones). | 5 |
| Cancelar y reprogramar asesoría (HU-14) | ✅ | `POST .../cancel/` y `.../reschedule/` con el tiempo mínimo del parámetro `cancel-min-hours` (por defecto 2 h), editable en Parámetros generales. | — | — | 4 |
| Agenda de asesorías (HU-15) | 🟡 | Calendario semanal y mensual con todas las citas del periodo (`/advisories/agenda/` + detalle de cada cita) y, debajo, lista con búsqueda, filtros (estado, periodo, tema, modalidad) y paginación. El detalle permite registrar resultado o inasistencia (`…/record/`), **cambiar fecha y hora** y **rechazar**. | El backend no tiene acciones del personal para cambiar la fecha o rechazar, y la agenda solo trae las citas de las jornadas del propio usuario (el administrador no ve las de todos). En modo API esas acciones muestran un aviso. | **Back:** `POST /advisories/agenda/appointments/<id>/reschedule/` y `…/reject/`, `scope=all` en la agenda para quien gestiona asesorías, e incluir `need_description` y `attended` en el listado. | 4 |
| Inventario de tablets (HU-21) | ✅ | `/tablets/manage/`: crear, editar y cambiar estado: Disponible, En mantenimiento, **Dañada** o **Dada de baja** (igual que el backend). "Prestada" se deduce de los préstamos en curso y no se elige a mano. Solo administrador. | — | — | 4 |
| Disponibilidad y solicitud de tablets (HU-22) | ✅ | `GET /tablets/availability/` y `POST /tablets/loans/` (el backend asigna la tablet). Sin motivo del préstamo: el backend no lo usa, así que se retiró de la solicitud y del detalle. | — | — | 4 |
| Entrega y devolución (HU-23) | ✅ | `.../deliver/` y `.../return/` con estado del equipo, accesorios y observaciones. | La tablet la asigna el backend al solicitar; el selector de tablet de la entrega no se envía. Opciones en el documento de correcciones (Parte 3). | — | 4 |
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
| Estadísticas (HU-26) | 🟡 | Indicadores (total, promedio mensual y mes pico, servicio y facultad con más usos, tasas de finalización y de cancelación, uso por estudiantes), dona de participación por servicio, usos por mes apilados por servicio, mapa de calor facultad × servicio, donas por tipo de usuario y modalidad, barras por estado y programas, datos curiosos de Upecito; filtros, tabla de datos y exportación a Excel y CSV (`/statistics/summary/` y `/statistics/export/`). Solo administrador. **Ya lee** `unique_users`, `by_department`, `by_service_month` y `by_service_department` si el resumen los trae: con ellos usa una sola petición, toma la facultad registrada y muestra usuarios únicos y usos por persona. | Hoy el backend no los entrega: los cruces se arman con un resumen por servicio (5 peticiones), la facultad se deduce del programa y no hay usuarios únicos. | **Back:** agregar esos cuatro campos al resumen (formato en el documento de correcciones). | 4 |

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
| Asesorías | `mocks/advisories.ts` | 4 temas (franjas bloqueadas, vigencia, excepciones) y 19 citas (pasadas y futuras, en todos los estados). | Asesorías, agenda del facilitador, configuración. | Módulo de asesorías. (**Ya conectado**: en modo API ya no se usa.) |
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
| Texto del reglamento | `pages/public/RegisterPage.tsx` (paso final del registro) | Párrafo de ejemplo del reglamento de servicios. | Texto oficial (contenido administrable). |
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
- **Datos de muestra en gestión** (`src/services/api/fallback.ts`): mientras el backend no tenga temas de asesoría, inventario de tablets o préstamos, esos listados se completan con información de muestra en memoria. Los usuarios nunca se completan con muestras: el backend rechaza a quien no exista o no tenga el rol, así que los selectores de personas solo ofrecen cuentas reales. No se persiste y las operaciones sobre ella se resuelven localmente. Cuando el backend devuelve datos reales, no interviene. 
