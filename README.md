# Biblioteca UPC — Frontend

Portal integrado de servicios de la Biblioteca (Biblioteca) de la Universidad Popular del Cesar.
**Avance de frontend**, conectado al backend (Django) en lo que este ya expone; el resto usa datos de demostración.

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

**Modo mixto:** con API real: login y sesión, perfil, servicios, contenidos, recursos, usuarios y roles, parámetros generales, **capacitaciones** (líneas, solicitud, gestión con nueva fecha, responsable y cierre), **autoarchivo** (guía y estado del repositorio), **asesorías**, **espacios**, **tablets**, **"Mis solicitudes"** unificado con detalle e historial, y **estadísticas** con exportación a Excel/CSV. La campana de notificaciones también es real. Con datos de ejemplo: solo las actividades de la Biblioteca (el backend no tiene ese módulo). Ver las tablas de estado más abajo.

## Stack

Vite · React 19 · TypeScript · React Router · Tailwind CSS 4 · TanStack Query · react-hook-form + zod · Recharts · date-fns · lucide-react.

## Demo por roles

Usa el selector **“Demo: …”** de la barra superior (o `/login`) para cambiar de rol: **Visitante, Estudiante, Facilitador y Administrador**.
Los datos son ficticios y viven en memoria: se reinician al recargar.

- **Administrador:** acceso total.
- **Facilitador:** solo ve las **áreas** que el administrador le asigna (Usuarios y permisos → Gestionar rol): asesorías, capacitaciones, actividades, espacios y tablets.
- El usuario "Estudiante (primer ingreso)" del login muestra la pantalla de completar perfil.

## Estructura

```
src/
  config/      externalLinks.ts (URLs de Koha/repositorio), roles.ts, navigation.ts, schedule.ts
  types/       modelos de datos (contrato con el backend)
  services/
    contracts/ interfaces que la UI necesita (ISpacesService, …)
    mock/      implementación con datos en memoria
    api/       (vacío) implementación real futura — ver README interno
    index.ts   ÚNICO lugar que elige mock o api
  mocks/       datos de demostración, separados de los componentes
  context/     AuthContext (sesión demo por rol)
  hooks/       useData (claves de caché y mutaciones con avisos)
  components/  ui/ · layout/ · calendar/ · domain/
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
- Los resultados de búsqueda de recursos son de ejemplo; el botón “Consultar recurso” apunta al Vortal (`externalLinks.vortal`, provisional).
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
| Permisos del usuario (`/me/access/`) | ✅ | Roles y permisos de la sesión, traducidos a rol + áreas del frontend (`roleMapping.ts`). | — | — | 5 |
| Perfil del usuario (HU-06) | 🟡 | Lee y edita teléfono y programa (`GET/PATCH /me/`). | El backend solo permite `phone`, `program`, `department` y `semester`. No existen sede, correo de respaldo, aceptación del reglamento ni foto de perfil (la foto se guarda solo en el navegador). | **Back:** agregar campos `campus`, `backup_email`, `terms_accepted_at`, `profile_completed` y subida de foto (`avatar`). **Front:** enviarlos en `updateProfile` y leerlos en `toUser`. | 3 |
| Usuarios y roles (HU-07) | ✅ | Listar usuarios y asignar/retirar roles (`/users/`, `/roles/`, `/users/<id>/roles/`). | El área "Actividades" no existe como rol en el backend; "Desactivar usuario" no tiene endpoint. | **Back:** rol "Gestor de actividades" y `PATCH /users/<id>/` con `is_active`. **Front:** mapear el rol nuevo y llamar al endpoint. | 5 |
| Servicios del portal (HU-01) | ✅ | Tarjetas de servicios (`GET /portal/services/`). Si el backend no tiene servicios, se muestran los de ejemplo. | El fixture del backend llama "Préstamo Virtualteca" al servicio de tablets (el front lo muestra como "Préstamo de tablets"). | **Back:** cargar los servicios reales (`loaddata portal_services`) y renombrarlo. **Front:** retirar el ajuste de nombre (`displayName`). | 4 |
| Catálogo Koha (HU-02) | 🟡 | Botones que abren el OPAC de Koha (URL en `config/externalLinks.ts`). | El backend sí tiene `GET /portal/koha-opac/` (disponibilidad del catálogo) pero el front aún no lo consulta. | **Front:** consultar el endpoint y mostrar aviso de indisponibilidad. | 3 |
| Recursos académicos (HU-03) | ✅ | Lista de recursos por categoría (`GET /portal/resources/`). Si no hay recursos cargados, se muestran ejemplos. | El backend no tiene búsqueda ni tipo (libro, artículo, tesis): el filtro es solo del front. | **Back:** parámetros `search` y `type` en el endpoint. **Front:** enviarlos en `searchResources`. | 4 |
| Contenidos del portal (HU-04) | ✅ | Crear, editar, publicar, ocultar, reordenar y eliminar (`/portal/manage/contents/`); avisos publicados en la portada. | El backend no tiene "ubicación en el portal" ni publicación programada ni imagen adjunta. El tipo "Servicio" se guarda como "Página". | **Back:** campos `location`, `scheduled_at`, `image`. **Front:** incluirlos en el formulario y el mapeo. | 4 |
| Parámetros generales (HU-28) | 🟡 | Periodos, festivos, horarios de atención y anticipación mínima para solicitar (`/config/...`). | El tiempo mínimo para cancelar y los textos de correo solo se guardan en la sesión. Las plantillas del backend (`/notifications/templates/`) usan variables `{first_name}` y el front `{{nombre}}`. | **Back:** parámetro `cancel-min-hours`. **Front:** leer/guardar las plantillas y unificar el formato de variables. | 4 |
| Actividades de la Biblioteca (portal y gestión) | ❌ | Próximas actividades, historial y gestión. | No existe el módulo en el backend. | **Back:** modelo `Activity` (título, fecha, hora, lugar, descripción, resumen), endpoints público y de gestión, y rol. **Front:** `api/contentService` (listActivities/saveActivity/removeActivity). | 3 |

### Sprint 2 — Espacios, reservas y notificaciones (HU-16 a HU-20 y HU-27)

Backend nuevo (carpeta `BACKEND NUEVO`): espacios y reservas ya tienen endpoints; las notificaciones del backend son **por correo** (no hay bandeja dentro del portal).

| Funcionalidad | Estado | Descripción | Razón (si no está completa) | Qué hacer para lograrla | Imp. |
|---|---|---|---|---|---|
| Catálogo de espacios + foto (HU-16) | ✅ | Listar (público y gestión), crear, editar, cambiar estado y subir foto (`/spaces/`, `/spaces/manage/`, multipart). Al crear un espacio se registra su horario de oficina. | El backend no tiene tipo de espacio, piso ni características; el front muestra valores fijos. | **Back:** campos `kind`, `floor`, `features`. **Front:** enviarlos en `spacesService.save`. | 4 |
| Disponibilidad semanal y mensual (HU-17) | ✅ | Calendario público desde `GET /spaces/<id>/availability/` (semana y mes), traducido a las franjas de 2 h del portal. | — | — | 5 |
| Solicitud de reserva y alternativas (HU-18) | ✅ | `POST /spaces/reservations/`; las alternativas se calculan con la disponibilidad real. Los errores de capacidad y choque llegan con mensaje claro. | — | — | 5 |
| Mis reservas | ✅ | Reservas del usuario desde `/me/requests/?service=SPACE_RESERVATION` (con su detalle e historial) y cancelación propia (`POST /spaces/reservations/<request_id>/cancel/`, hasta la hora de inicio). | — | — | 4 |
| Gestión interna de reservas (HU-19) | ✅ | Bandeja (`/spaces/manage/reservations/`), aprobar, rechazar, cancelar, modificar y crear a nombre de terceros. | El historial de cada reserva solo trae el evento de creación (el detalle con historial no se consulta aún). | **Front:** pedir `/spaces/manage/reservations/<id>/` al abrir el detalle. | 5 |
| Bloqueos institucionales (HU-20) | 🟡 | Crear bloqueos por días o por franja (`POST /spaces/blocks/`) con aviso de reservas afectadas (se calcula sin crear nada). | El backend no lista ni elimina bloqueos: la lista sale de los creados en este navegador y "Quitar" no funciona. | **Back:** `GET /spaces/blocks/` y `DELETE /spaces/blocks/<id>/`. **Front:** `spacesService.listBlocks/removeBlock`. | 4 |
| Notificaciones (campana) (HU-27) | ✅ | Campana y página de notificaciones desde `/notifications/me/`, marcar una o todas como leídas. | La campana no trae el estado del envío del correo (Enviada/Fallida): ese dato ya no se muestra. Solo aparecen eventos con plantilla de correo activa. | **Back:** exponer `status` en `/notifications/me/` si se quiere mostrar. | 3 |

### Sprint 3 — Asesorías y préstamo de tablets (HU-13, 14, 15, 21, 22, 23 y 24)

Backend nuevo: asesorías y tablets tienen endpoints completos (salvo cancelar un préstamo de tablet).

| Funcionalidad | Estado | Descripción | Razón (si no está completa) | Qué hacer para lograrla | Imp. |
|---|---|---|---|---|---|
| Temas y jornadas de asesoría (HU-13) | ✅ | Temas (`/advisories/manage/topics/`) y jornadas de mañana (8–12) y tarde (14–18) con facilitador, cupos, modalidad, vigencia y excepciones. Las "franjas bloqueadas" del front se guardan como jornadas en los días que se atienden. | Una hora suelta bloqueada dentro de un bloque no se puede representar: si un día tiene al menos una hora libre en la mañana (o la tarde) se atiende todo el bloque. Solo se sincronizan excepciones de día completo. | **Back:** aceptar horas sueltas, o **Front:** configurar por bloques de mañana/tarde. | 5 |
| Disponibilidad y agendamiento (HU-14) | ✅ | Franjas (`GET /advisories/topics/<id>/slots/`) y agendar (`POST /advisories/appointments/`). | El backend solo devuelve franjas con cupo: una franja llena aparece como "No disponible" y no como "Ocupado". La facultad no se guarda en el backend. | **Back:** devolver también franjas llenas y guardar facultad. | 5 |
| Cancelar y reprogramar asesoría (HU-14) | ✅ | `POST .../cancel/` y `.../reschedule/` con la regla de tiempo mínimo del backend. | La regla viene de `ADVISORY_CANCEL_HOURS` (por defecto 2 h), no del parámetro del portal. | **Back:** leer el parámetro de `/config/parameters/`. | 4 |
| Agenda del facilitador (HU-15) | ✅ | Agenda por semanas (`/advisories/agenda/`; se piden la semana anterior y las 8 siguientes) con detalle, resultado e inasistencia. | Se hace una petición por cita para traer el detalle; conviene que el listado incluya la necesidad y la asistencia. | **Back:** incluir `need_description` y `attended` en el listado. | 4 |
| Inventario de tablets (HU-21) | ✅ | `/tablets/manage/`: crear, editar y cambiar estado. "Prestada" se deduce de los préstamos en curso. | El backend distingue "Dañada" y "Dada de baja"; el front las junta en "No disponible". | — | 4 |
| Disponibilidad y solicitud de tablets (HU-22) | ✅ | `GET /tablets/availability/` y `POST /tablets/loans/` (el backend asigna la tablet). | El backend no guarda el motivo del préstamo. | **Back:** campo `purpose`. | 4 |
| Entrega y devolución (HU-23) | ✅ | `.../deliver/` y `.../return/` con estado del equipo, accesorios y observaciones. | La tablet la asigna el backend al solicitar; el front ya no la elige al entregar. | — | 4 |
| Préstamos vencidos y alertas (HU-24) | 🟡 | Los vencidos llegan con estado `OVERDUE` (los marca el comando `check_overdue_loans` del backend). | Hay que programar el comando cada 15 minutos en el servidor. El portal no muestra la lista de novedades (`/tablets/incidents/`). | **Back/DevOps:** programar el comando. **Front:** pantalla de novedades. | 3 |
| Cancelar préstamo de tablet | ✅ | El usuario cancela su préstamo reservado desde "Mis solicitudes" (`/tablets/loans/<id>/cancel/`); el personal, desde Préstamos con motivo (`/tablets/manage/loans/<id>/cancel/`). | — | — | 3 |

### Otras funcionalidades (historias de sprints anteriores o transversales)

| Funcionalidad | Estado | Descripción | Razón | Qué hacer para lograrla | Imp. |
|---|---|---|---|---|---|
| Mis solicitudes de capacitación | ✅ | Incluidas en "Mis solicitudes" unificado (ver Iteración 4). | — | — | 4 |

### Iteración 4 — Capacitaciones, seguimiento, estadísticas y Release 1.0 (HU-08 a HU-12, HU-25, HU-26)

Backend Release 1.0 (carpeta `BACKEND NUEVO 3`).

| Funcionalidad | Estado | Descripción | Razón (si no está completa) | Qué hacer para lograrla | Imp. |
|---|---|---|---|---|---|
| Líneas de formación — consulta (HU-09) | ✅ | Líneas activas en el formulario y en Capacitaciones (`GET /trainings/lines/`, pública). | — | — | 5 |
| Líneas de formación — gestión (HU-09) | ✅ | Crear, editar, activar y desactivar (`/trainings/lines/manage/`). Nombre único sin importar mayúsculas (CA2). Si la línea tiene solicitudes activas se pide confirmación (409 → `?confirm=true`, CA3). | El backend no tiene duración ni modalidad por línea: se retiraron del formulario. | — | 4 |
| Solicitar capacitación (HU-10) | ✅ | `POST /trainings/requests/` con el id real de la línea; los errores de día hábil y anticipación muestran la fecha sugerida. | — | — | 5 |
| Guía de autoarchivo (HU-11) | ✅ | Página pública `/autoarchivo` (`/portal/self-archive/`) con el estado del repositorio (`/repository-status/`). Enlaces desde Recursos, Capacitaciones y el pie de página. La URL se edita en Parámetros generales (`repository-url`). | El texto de la guía y la URL los define la Biblioteca. | **Biblioteca:** publicar el contenido `autoarchivo` y escribir la URL. | 4 |
| Gestión de solicitudes de capacitación (HU-12) | ✅ | Bandeja (`/trainings/requests/manage/`), detalle con historial, aprobar, rechazar (motivo), proponer fecha y hora, asignar responsable (`/requests/manage/responsibles/`), registrar resultado y participantes (cierre) y cancelar. | — | — | 5 |
| Respuesta a la nueva fecha (HU-12, CA4) | ✅ | En "Mis solicitudes" el usuario acepta o rechaza la fecha propuesta (`accept-date` / `decline-date`). | — | — | 4 |
| Mis solicitudes unificado (HU-08) | ✅ | Una sola lista de todos los servicios (`GET /me/requests/`) con el estado real del backend, detalle del servicio e historial (`/me/requests/<id>/`). Cancela capacitaciones (con motivo), asesorías, reservas de espacio y préstamos de tablet reservados. | — | — | 5 |
| Mi actividad | ✅ | Últimos cambios de estado de las solicitudes del usuario en "Mi información" (`/me/activity/`). | — | — | 3 |
| Registro estadístico (HU-25) | ✅ | Lo hace el backend al crear y al cambiar de estado cada solicitud; el portal lo consulta en Estadísticas. | Solicitudes anteriores al Release: `python manage.py backfill_usage` (una vez). | — | 4 |
| Estadísticas (HU-26) | ✅ | Indicadores, usos por mes, servicio, estado, tipo de usuario, modalidad y programa; filtros por periodo (o rango), servicio, tipo de usuario, modalidad, estado y programa; tabla de datos y exportación a Excel y CSV del backend (`/statistics/summary/` y `/statistics/export/`). Solo administrador (`statistics.view_reports`). | Las fechas son las del servicio: lo que aún no ocurre no cuenta (el backend recorta `to` a hoy y el portal muestra el periodo aplicado). | — | 4 |

---

## Datos de demostración existentes

**Meta del proyecto:** que al finalizar el desarrollo **no exista ningún dato de demostración**: todo debe venir del backend y poder gestionarse desde la aplicación.

Todos los datos de demostración viven **en memoria** (`src/services/mock/db.ts`) y se reinician al recargar la página. Con `npm run dev` (modo API) solo se usan en lo que el backend aún no tiene; con `npm run dev:mock` se usan en todo.

### Datos de ejemplo (src/mocks)

| Dato | Archivo | Qué contiene | Dónde se ve | Se reemplaza con |
|---|---|---|---|---|
| Usuarios | `mocks/users.ts` | 9 usuarios ficticios (estudiantes, 2 facilitadores con áreas, 1 administrador, 1 de primer ingreso) y el usuario demo por rol. | Selector "Demo", chips del login (solo modo mock), listas de solicitantes, citas y reservas. | `/users/`, `/me/` (usuarios reales). |
| Servicios del portal | `mocks/services.ts` | 4 tarjetas (capacitaciones, asesorías, espacios, tablets). | Inicio y Servicios cuando el backend no tiene servicios. | `GET /portal/services/` con los servicios cargados. |
| Recursos académicos | `mocks/resources.ts` | 6 resultados "(ejemplo)". | Recursos, cuando el backend no tiene recursos. | `GET /portal/resources/` con recursos reales. |
| Actividades | `mocks/activities.ts` | 4 próximas + 4 realizadas + 12 generadas, con lugares y resúmenes ficticios. | Inicio, Actividades, Mi cuenta, gestión de actividades. | Módulo de actividades del backend. |
| Contenidos | `mocks/contents.ts` y `exampleContents` en `ContentsAdminPage.tsx` | 6 contenidos (modo mock) y 3 filas ilustrativas cuando la lista está vacía. | Gestión de contenidos. | `/portal/manage/contents/` (ya conectado). |
| Líneas y solicitudes de capacitación | `mocks/training.ts` | 5 líneas (4 activas) y 6 solicitudes. | Capacitaciones y gestión (solo modo mock). | (**Ya conectado**: en modo API ya no se usa.) |
| Asesorías | `mocks/advisories.ts` | 4 temas (franjas bloqueadas, vigencia, excepciones) y 19 citas (pasadas y futuras, en todos los estados). | Asesorías, agenda del facilitador, configuración. | Módulo de asesorías. (**Ya conectado**: en modo API ya no se usa.) |
| Espacios y reservas | `mocks/spaces.ts` | 2 salas, 7 reservas, 1 bloqueo y la lista de propósitos. | Espacios, reservas, bloqueos, gestión. | Módulo de espacios. (**Ya conectado**: en modo API ya no se usa.) |
| Tablets y préstamos | `mocks/tablets.ts`, `mocks/tabletLoans.ts` | 14 equipos ficticios (códigos `TAB-DEMO-###`) y 5 préstamos (uno vencido, uno por entregar, devueltos con y sin novedad). | Tablets, solicitud, entrega/devolución, vencidos. | Módulo de tablets. (**Ya conectado**: en modo API ya no se usa.) |
| Solicitudes del usuario | `mocks/requests.ts` | 6 solicitudes del estudiante demo. | Mis solicitudes (solo modo mock). | (**Ya conectado**: `GET /me/requests/`.) |
| Notificaciones | `mocks/notifications.ts` | 2 notificaciones del estudiante demo (el resto se genera al operar). | Campana y Notificaciones. | Módulo de notificaciones. |
| Parámetros | `mocks/settings.ts` | Periodos, festivos, horarios y textos de ejemplo; el tiempo mínimo para cancelar y los textos de correo se guardan solo en la sesión. | Parámetros generales (parte local). | `/config/...` y `/notifications/templates/`. |
| Estadísticas | `mocks/statistics.ts` | Cifras generadas por fórmula según los filtros. | Estadísticas y gráfica del panel principal (solo modo mock). | (**Ya conectado**.) |
| Guía de autoarchivo | `mocks/resources.ts` (`mockSelfArchiveGuide`) | Texto de ejemplo de la guía. | `/autoarchivo` (solo modo mock). | (**Ya conectado**: contenido `autoarchivo` del backend.) |

### Datos y textos de demostración incrustados en el código

| Dato | Dónde | Qué es | Se reemplaza con |
|---|---|---|---|
| Ajuste de nombre "Virtualteca" | `services/api/contentService.ts` (`displayName`) | Muestra "Préstamo de tablets" en lugar del nombre del fixture. | Renombrar el servicio en la base de datos. |
| Fotografía de portada | `public/hero.jpg` | Foto del campus (de un medio de prensa; falta confirmar su uso). | Imagen oficial de la Universidad. |
| Fotografías de espacios | `components/domain/SpaceCard.tsx` | Marcador (degradado + ícono) cuando el espacio no tiene foto. | Fotos subidas por el administrador. |
| Sedes | `pages/user/ProfileCompletePage.tsx` | "Sede Sabanas (Valledupar)" y "Otra sede". | Catálogo de sedes del backend. |
| Texto del reglamento | `pages/user/ProfileCompletePage.tsx` | Párrafo de ejemplo del reglamento de servicios. | Texto oficial (contenido administrable). |
| Condiciones de uso de tablets | `pages/public/TabletsPage.tsx`, `pages/user/TabletRequestPage.tsx` | Reglas de ejemplo (uso en campus, devolución el mismo día…). | Contenido administrable / parámetros. |
| Datos de contacto | `components/layout/Footer.tsx` | "Por definir con la Biblioteca". | Datos oficiales (contenido administrable). |
| Tipos de usuario del perfil | `pages/user/ProfileCompletePage.tsx` | Lista fija (pregrado, posgrado, docente, administrativo). | Catálogo del backend. |
| Facultades y programas | `config/academics.ts` | Lista real, pero fija en el código. | Catálogo del backend (administrable). |
| Lugares de actividades | `config/activities.ts` | Lista real, pero fija en el código. | Catálogo de lugares del backend. |
| Horario de oficina | `config/schedule.ts` | L–V 8–12 y 14–18, sáb 8–12, fijo en el código (no sale de Parámetros generales). | Parámetros generales del backend. |
| Áreas de gestión | `config/roles.ts` | Asesorías, capacitaciones, actividades, espacios y tablets, mapeadas a roles del backend en `roleMapping.ts`. | Permisos por módulo del backend. |
| Usuario demo y selector de rol | `components/layout/RoleSwitcher.tsx`, `pages/public/LoginPage.tsx` | Solo existen en modo mock. | Desaparecen con la autenticación real. |

---

## Caché de datos y datos de muestra (modo API)

- **Caché en memoria** (`src/services/queryClient.ts`): los datos se consideran frescos 5 minutos y se conservan 10 sin uso; sin refetch al volver a la pestaña y un solo reintento (nunca ante errores 4xx). Las acciones (`useAction`) invalidan solo las consultas afectadas. Al cerrar sesión o cambiar de cuenta se cancela y vacía toda la caché (`AuthContext`). Nada se guarda en el navegador.
- **Datos de muestra en gestión** (`src/services/api/fallback.ts`): mientras el backend no tenga usuarios (facilitadores y estudiantes), temas de asesoría, inventario de tablets o préstamos, esos listados se completan con información de muestra en memoria. No se persiste y las operaciones sobre ella se resuelven localmente. Cuando el backend devuelve datos reales, no interviene. 
