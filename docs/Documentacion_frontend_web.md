# Documentación del frontend web de BiblioUPC

Este documento describe cómo está construido hoy el **portal web** de BiblioUPC (repositorio `biblioteca-upc-frontend`, versión 0.1.0): stack, estructura de carpetas, rutas, roles, tema visual, componentes y conexión con el backend. Sirve para que el grupo de la app móvil compare con lo que ellos llevan y para que alguien nuevo en el equipo se ubique rápido.

- **Fecha de corte:** 2 de noviembre de 2026.
- **Fuente:** el código de `src/` y el `README.md` del repositorio.
- **Estados:** ✅ conectado a la API real · 🟡 parcial · ❌ solo datos de demostración.

> Si cambia la estructura, una ruta, un componente compartido o un color, este documento se actualiza en el mismo PR.

## 1. Resumen

El portal consulta el backend para las reservas, las asesorías, las capacitaciones, los préstamos de tablets, las notificaciones y las estadísticas. El modo de demostración se ejecuta con `npm run dev:mock`.

| Dato | Valor |
|---|---|
| Qué es | Portal de servicios de la Biblioteca de la Universidad Popular del Cesar: capacitaciones, asesorías, reserva de espacios, préstamo de tablets, recursos y catálogo Koha |
| Roles | Visitante, Comunidad universitaria, Facilitador, Gestor de espacios y Administración de la biblioteca |
| Tamaño | 125 archivos en `src/` (≈ 11.500 líneas) |
| Pantallas | 36 páginas en `src/pages/` |
| Componentes compartidos | 33 en `src/components/` |
| Diseño de referencia | 12 capturas de Figma en `design/` |

## 2. Stack tecnológico

| Capa | Herramienta | Versión | Para qué se usa |
|---|---|---|---|
| Compilación | Vite | ^8.3.2 | Servidor de desarrollo y build (`dist/`) |
| UI | React | ^19.3.0 | Componentes y pantallas |
| Lenguaje | TypeScript | ^7.0.2 | Tipado estricto (`strict: true`) |
| Rutas | React Router DOM | ^7.18.4 | `createBrowserRouter` con rutas anidadas y guardas |
| Estilos | Tailwind CSS | ^4.3.3 | Clases utilitarias; el tema se define en CSS con `@theme` |
| Datos | TanStack Query | ^5.104.1 | Caché, consultas y mutaciones |
| Formularios | react-hook-form + zod | ^7.89.0 / ^4.6.5 | Validación de formularios con esquemas |
| Gráficas | Recharts | ^3.10.1 | Estadísticas y panel principal |
| Fechas | date-fns | ^4.4.0 | Formato de fechas en español |
| Íconos | lucide-react | ^1.52.0 | Íconos por nombre (`<Icon name="…" />`) |

El alias `@/` apunta a `src/` (configurado en `vite.config.ts` y `tsconfig.json`), así que los imports se escriben como `@/components/ui/Button`.

## 3. Estructura de carpetas

```
biblioteca-upc-frontend/
├─ index.html              Página base: idioma es, favicon y fuente de Google Fonts
├─ vite.config.ts          Plugins de React y Tailwind, alias @/
├─ .env.development        VITE_API_URL=http://localhost:8000/api/v1
├─ public/                 Archivos estáticos: logos UPC, favicon, foto de portada
├─ design/                 Capturas de Figma (referencia visual, no se compilan)
├─ docs/                   Esta documentación
└─ src/
   ├─ main.tsx             Punto de entrada: monta los proveedores y el router
   ├─ styles/index.css     Tema visual (paleta y tipografía) con @theme de Tailwind
   ├─ types/index.ts       Modelos de datos: el contrato con el backend
   ├─ config/              Valores fijos de la app
   │  ├─ env.ts            Lee VITE_API_URL y decide el modo (API o mock)
   │  ├─ roles.ts          Roles, áreas de gestión y pantalla inicial por rol
   │  ├─ navigation.ts     Menús: barra pública, píldoras, sidebar y Mi espacio
   │  ├─ externalLinks.ts  URLs de Koha, repositorio y Vortal
   │  ├─ academics.ts      Facultades y programas
   │  └─ schedule.ts       Horario de oficina
   ├─ context/
   │  └─ AuthContext.tsx   Sesión del usuario: useAuth()
   ├─ hooks/
   │  └─ useData.ts        Claves de caché (qk) y useAction para mutaciones
   ├─ services/
   │  ├─ contracts/        Interfaces que la UI necesita (IAuthService, ISpacesService…)
   │  ├─ api/              Implementación real contra el backend Django
   │  ├─ mock/             Implementación en memoria con datos de demostración
   │  ├─ index.ts          ÚNICO lugar que elige api o mock
   │  └─ queryClient.ts    Configuración de la caché de TanStack Query
   ├─ mocks/               Datos de demostración (14 archivos), separados de la UI
   ├─ utils/               Fechas (dates.ts), estadísticas (stats.ts) y ayudas (misc.ts)
   ├─ components/
   │  ├─ ui/               Piezas genéricas: botón, tarjeta, modal, tabla…
   │  ├─ layout/           Marcos de página: barra superior, sidebar, pie
   │  ├─ calendar/         Calendarios semanal y mensual de espacios
   │  └─ domain/           Piezas de negocio: tarjetas de servicio, línea de tiempo…
   ├─ pages/
   │  ├─ public/           Portal sin sesión (11 pantallas)
   │  ├─ user/             Mi espacio del usuario (9 pantallas)
   │  ├─ facilitator/      Panel y agenda del facilitador (2)
   │  ├─ library/          Operación de la biblioteca (7)
   │  └─ admin/            Administración (7)
   └─ routes/
      ├─ router.tsx        Mapa de rutas
      ├─ ProtectedRoute.tsx Exige sesión, rol o área
      └─ ProfileGate.tsx   Obliga a completar el perfil en el primer ingreso
```

**Reglas de la estructura**

1. Las páginas nunca importan de `services/api` ni de `services/mock`: piden los datos con `useQuery` / `useAction` y llaman a `services` (de `services/index.ts`).
2. Los datos de demostración viven en `src/mocks/`, no dentro de los componentes (las pocas excepciones están listadas en el README).
3. Lo que podría cambiar sin tocar pantallas (URLs, roles, menús, horarios) va en `src/config/`.
4. Una pantalla = un archivo en `pages/<módulo>/` con `export default`. Los componentes compartidos usan `export` con nombre.

### Cómo arranca la aplicación

`main.tsx` envuelve la app en este orden:

```
StrictMode
└─ QueryClientProvider   caché de datos
   └─ ToastProvider      avisos de éxito y error
      └─ AuthProvider    sesión y rol del usuario
         └─ RouterProvider   rutas y pantallas
```

## 4. Rutas y pantallas

Hay tres marcos de página (layouts):

- **Sin layout:** solo `/login`.
- **`PublicLayout`** (barra superior + pie): portal público y Mi espacio.
- **`ManagementLayout`** (sidebar + contenido): área de gestión.

Las rutas se protegen con `ProtectedRoute` (por rol o por área asignada) y `ProfileGate` (si el perfil está incompleto, redirige a "Completa tu perfil"). Sin sesión, `ProtectedRoute` lleva a `/login` y recuerda a dónde quería ir el usuario.

### 4.1 Portal público (cualquiera, sin sesión)

| Ruta | Pantalla | Archivo |
|---|---|---|
| `/` | Inicio | `public/HomePage.tsx` |
| `/servicios` | Servicios | `public/ServicesPage.tsx` |
| `/recursos` | Recursos y catálogo | `public/ResourcesPage.tsx` |
| `/capacitaciones` | Información de capacitaciones | `public/TrainingInfoPage.tsx` |
| `/autoarchivo` | Guía de autoarchivo | `public/SelfArchivePage.tsx` |
| `/asesorias` | Asesorías | `public/AdvisoryPage.tsx` |
| `/espacios` | Espacios y disponibilidad | `public/SpacesPage.tsx` |
| `/tablets` | Préstamo de tablets | `public/TabletsPage.tsx` |
| `/login` | Inicio de sesión | `public/LoginPage.tsx` |
| cualquier otra | Página no encontrada | `public/NotFoundPage.tsx` |

### 4.2 Mi espacio (usuarios con sesión)

| Ruta | Pantalla | Archivo |
|---|---|---|
| `/mi-espacio` | Mi información | `user/AccountPage.tsx` |
| `/mi-espacio/solicitudes` | Mis solicitudes | `user/MyRequestsPage.tsx` |
| `/mi-espacio/reservas` | Mis reservas | `user/MyReservationsPage.tsx` |
| `/mi-espacio/notificaciones` | Notificaciones | `user/NotificationsPage.tsx` |
| `/mi-espacio/completar-perfil` | Completa tu perfil | `user/ProfileCompletePage.tsx` |
| `/mi-espacio/capacitacion/nueva` | Solicitar capacitación | `user/TrainingRequestPage.tsx` |
| `/mi-espacio/reservar` | Reservar espacio | `user/ReservePage.tsx` |
| `/mi-espacio/tablet` | Solicitar tablet | `user/TabletRequestPage.tsx` |

Las cuatro primeras van dentro de `user/AccountLayout.tsx`, que pinta las pestañas de Mi espacio.

### 4.3 Gestión (Facilitador y Administrador)

| Ruta | Pantalla | Quién la ve |
|---|---|---|
| `/biblioteca` | Panel principal | Facilitador y Administrador |
| `/facilitador` | Panel del facilitador | Área **asesorías** |
| `/facilitador/agenda` | Agenda de asesorías | Área **asesorías** |
| `/biblioteca/capacitaciones` | Solicitudes de capacitación | Área **capacitaciones** |
| `/biblioteca/reservas` | Reservas de espacios | Área **espacios** |
| `/biblioteca/bloqueos` | Bloqueos institucionales | Área **espacios** |
| `/biblioteca/tablets` | Inventario de tablets | Área **tablets** |
| `/biblioteca/prestamos` | Préstamos de tablets | Área **tablets** |
| `/admin/contenidos` | Contenidos del portal | Solo Administrador |
| `/admin/usuarios/roles` | Usuarios → Roles y permisos | Solo Administrador |
| `/admin/usuarios/validar` | Usuarios → Validar cuentas | Solo Administrador |
| `/admin/lineas-formacion` | Líneas de formación | Solo Administrador |
| `/admin/asesorias` | Solicitudes y temas de asesoría | Área **asesorías** |
| `/admin/espacios` | Catálogo de espacios | Solo Administrador |
| `/admin/estadisticas` | Estadísticas | Solo Administrador |
| `/admin/parametros` | Parámetros generales | Solo Administrador |

### 4.4 Menús (`config/navigation.ts`)

| Menú | Dónde aparece | Ítems |
|---|---|---|
| `publicNav` | Barra superior | Inicio, Servicios y Recursos |
| `servicePills` | Cinta de píldoras bajo la barra | Capacitaciones, Asesorías, Reserva de espacios, Préstamo de tablets, Recursos y catálogo |
| `managementNav` | Sidebar de gestión | Grupos: Gestión central, Operación y Administración |
| `accountNav` | Pestañas de Mi espacio | Mi información, Mis solicitudes, Mis reservas, Notificaciones y Gestión |

Cada ítem declara `roles` o `area`; la función `canSee()` decide si se muestra, así que menú y rutas usan la misma regla.

## 5. Roles y permisos (`config/roles.ts`)

| Rol | Qué puede hacer | Pantalla inicial |
|---|---|---|
| Visitante | Ver el portal público | `/` |
| Comunidad universitaria | Portal + Mi espacio (solicitar, reservar, ver sus solicitudes) | `/mi-espacio` |
| Facilitador | Asesorías y capacitaciones | `/biblioteca` |
| Gestor de espacios | Reservas y catálogo según sus permisos | `/biblioteca` |
| Administrador | Acceso total, incluida la Administración | `/biblioteca` |

Las cuatro áreas de gestión son asesorías, capacitaciones, espacios y tablets. Administración gestiona las cuatro. Los permisos adicionales del usuario habilitan contenidos, fotos del inicio y parámetros.

## 6. Tema visual

Todo el tema vive en `src/styles/index.css`, dentro del bloque `@theme` de Tailwind 4. Cada variable se convierte en clases: `--color-brand-700` da `bg-brand-700`, `text-brand-700`, `border-brand-700`, etc. La paleta es **la misma de la app móvil** (manual UPC 2024 + derivados AA); abajo se muestra con su equivalente en la app.

### 6.1 Marca

| Token web | Hex | Nombre en la app móvil | Uso en la web |
|---|---|---|---|
| `brand-50` | `#E8F4E8` | `primarioSuave` | Fondos suaves, tono de Recursos |
| `brand-100` | `#DCECCE` | — (solo web) | Fondos de apoyo |
| `brand-200` | `#B8D99C` | — (solo web) | Bordes suaves |
| `brand-500` | `#67A623` | `verde web` | Solo decorativo, **no para texto** |
| `brand-600` / `brand-700` | `#107B42` | `verdeOscuroUpc` / `primario` | Botón principal, enlaces, foco del teclado |
| `brand-800` | `#0B5A30` | `primarioOscuro` | Botón principal al pasar el mouse |
| `brand-900` | `#22490F` | — (solo web) | Texto sobre fondos verdes claros |
| `brand-950` | `#10350A` | — (solo web) | Bloques muy oscuros |

### 6.2 Neutros

| Token web | Hex | Nombre en la app móvil | Uso |
|---|---|---|---|
| `ink` | `#131B2E` | `texto` | Texto principal |
| `ink-soft` | `#5B6375` | `textoSecundario` | Texto de apoyo |
| `canvas` | `#F5F8F5` | `fondo` | Fondo de la página (`body`) |
| `surface` | `#FFFFFF` | `superficie` | Tarjetas, modales y menús |
| `tint` | `#EEF2EE` | `superficieVariante` | Recuadros dentro de una tarjeta |
| `line` | `#E1E7E1` | `borde` | Separadores |
| `line-strong` | `#7A867A` | `bordeFuerte` | Borde de los campos de texto (3:1) |

El foco del teclado (`:focus-visible`) es un contorno de 2 px en `#107B42`.

### 6.3 Colores por servicio (tipo `Tone`)

| Servicio | Tono | Acento | Fondo |
|---|---|---|---|
| Capacitaciones | `capacitaciones` | #A43AC1 | #F6EBF9 |
| Asesorías | `asesorias` | #2477A4 | #E9F1F6 |
| Espacios | `espacios` | #337F33 | #EBF2EB |
| Tablets | `tablets` | #D4212C | #FBE9EA |
| Repositorio | `repositorio` | #107B42 | #E7F2EC |
| Libros (Koha) | `prestamo` | #1B5E86 | #E8EFF3 |

`components/ui/Card.tsx` (`toneStyles`) aplica estos tonos a tarjetas, barras superiores y bordes.

### 6.4 Colores de estado (`StatusBadge`)

La web **redefine** las escalas `amber`, `emerald`, `red`, `sky` y `slate` de Tailwind con la paleta de la app. Por eso `bg-red-100` ya no es el rojo de Tailwind sino el de BiblioUPC.

| Tono | Fondo | Texto | Estado de la app | Etiquetas de la web que lo usan |
|---|---|---|---|---|
| `amber` | `#FEF3E3` | `#825A1E` | pendiente | Pendiente, Oculto, En mantenimiento |
| `green` | `#E5F2E5` | `#2B6B2B` | aprobada | Aprobada, Devuelta, Publicado, Disponible, Activo/Activa |
| `red` | `#F9E0E1` | `#B01B25` | rechazada | Rechazada, Inasistencia, Vencida |
| `blue` | `#E2F1FA` | `#1E648A` | nueva_fecha | Nueva fecha propuesta, En revisión, Agendada, Reservada, Prestada |
| `gray` | `#ECEDF1` | `#5B6375` | cancelada | Cancelada, Borrador, No disponible, Inactivo/Inactiva |
| `violet` | `#ECE9F7` | `#4B3A8C` | realizada | Completada, Finalizada, En curso, Entregada |

Igual que en la app, el estado siempre lleva su nombre escrito (con un punto de color), nunca solo el color.

### 6.5 Tipografía

La web carga Open Sans para texto y títulos en `index.html`, de acuerdo con la tipografía del manual UPC.

## 7. Componentes reutilizables

### 7.1 `components/ui/` — piezas genéricas (15)

| Componente | Qué hace |
|---|---|
| `Button` | Botón único de la app. Variantes: primary, soft, outline, ghost, danger, dangerSoft, accent y tablets. Con `to` navega dentro de la app; con `href` abre un enlace externo |
| `Card` | Tarjeta blanca con borde; exporta `toneStyles` (colores por servicio) |
| `Modal` | Diálogo basado en `<dialog>`: el navegador maneja foco, Esc y fondo inerte |
| `ConfirmDialog` | Confirmación con motivo opcional (rechazar, cancelar…) |
| `DataTable` | Tabla en escritorio; en el celular cada fila se vuelve una tarjeta etiqueta + valor |
| `FormField` | Etiqueta + control + ayuda/error accesibles; exporta `inputClass` |
| `ListToolbar` | Buscador y filtros centrados sobre una lista |
| `Pagination` | Paginación de listas (10 por página) |
| `Segmented` | Grupo de opciones tipo píldora (filtros, vista semanal/mensual) |
| `PageHeader` | Título, descripción, migas de pan (`Breadcrumbs`) y acciones |
| `StatusBadge` | Etiqueta de estado con su color (sección 6.4) |
| `States` | `EmptyState` (lista vacía o sin permiso) y `LoadingState` |
| `Toast` | Avisos flotantes: `ToastProvider` y `useToast()` |
| `Avatar` | Foto de perfil o iniciales |
| `Icon` | Ícono de lucide por nombre, para declararlos en configuración |

### 7.2 `components/layout/` — marcos de página (6)

| Componente | Qué hace |
|---|---|
| `PublicLayout` | Barra superior + contenido + pie (portal y Mi espacio) |
| `ManagementLayout` | Sidebar con submenús desplegables + contenido (gestión) |
| `Navbar` | Barra superior con menú, píldoras de servicios, campana y usuario |
| `Footer` | Pie de página con enlaces y contacto |
| `Logo` | Logo oficial de la UPC, sin modificar |
| `RoleSwitcher` | Selector "Demo: …" para cambiar de rol. **Solo demostración**: se retira con la autenticación institucional |

### 7.3 `components/calendar/` — calendarios de espacios (2)

| Componente | Qué hace |
|---|---|
| `WeekGrid` | Vista semanal por franjas, con `Legend` y `WeekNav` |
| `MonthGrid` | Vista mensual: un estado por día, sin datos de quien reservó |

### 7.4 `components/domain/` — piezas de negocio (10)

| Componente | Qué hace |
|---|---|
| `ServiceCard` | Tarjeta de servicio: descripción, público, forma de solicitud, horario (RF01) |
| `ResourceCard` | Resultado de búsqueda de recursos |
| `SpaceCard` | Foto del espacio, con marcador mientras no haya foto real |
| `TrainingRequestForm` | Formulario de solicitud de capacitación con confirmación (RF10) |
| `RescheduleModal` | Reprogramar una asesoría proponiendo fecha y hora (HU-14) |
| `RequestTimeline` | Historial de estados de una solicitud (HU-08) |
| `NotificationBell` | Campana con contador de no leídas (HU-27) |
| `EvolutionChart` | Gráfica de solicitudes por mes (Recharts) |
| `PhotoField` | Selector de foto con vista previa (PNG, JPG o WebP, máx. 3 MB) |
| `AvatarUploader` | Cambiar la foto de perfil (clic o arrastrar) |

## 8. Datos y conexión con el backend

### 8.1 Cómo viaja un dato

```
Página
  │  useQuery(qk.x, …)  /  useAction(…)          hooks/useData.ts
  ▼
services                                          services/index.ts
  │  ¿VITE_API_URL definida?
  ├─ sí → services/api/*Service.ts → http.ts → backend Django (/api/v1)
  └─ no → services/mock/*Service.ts → src/mocks (en memoria)
```

- Los contratos de `services/contracts/index.ts` se implementan en modo API y en modo demostración. Reservas y notificaciones usan el backend en modo API.
- **Cliente HTTP** (`services/api/http.ts`): guarda los tokens JWT (`biblioteca.tokens` en `localStorage`), renueva el token, traduce los errores a mensajes en español con nombres de campo amigables (`ApiError`) y maneja la paginación.
- **Tipos** (`types/index.ts`): todos los modelos (`User`, `ServiceRequest`, `TrainingRequest`, `Appointment`, `Space`, `Reservation`, `Tablet`, `TabletLoan`, `ContentItem`, `StatsReport`, `GeneralSettings`, `AppNotification`…) y las uniones de estado (`RequestStatus`, `LoanStatus`, `TabletStatus`…).

### 8.2 Caché y mutaciones

| Pieza | Dónde | Regla |
|---|---|---|
| Caché | `services/queryClient.ts` | Datos frescos 5 min, se guardan 10 min sin uso, sin recarga al volver a la pestaña, 1 reintento y ninguno ante errores 4xx. Nada se guarda en el navegador |
| Claves | `qk` en `hooks/useData.ts` | Todas las claves de caché en un solo objeto (`qk.spaces`, `qk.requests(userId)`…) |
| Mutaciones | `useAction` en `hooks/useData.ts` | Muestra aviso de éxito o error, invalida los prefijos indicados y siempre refresca la campana |
| Sesión | `context/AuthContext.tsx` | `useAuth()` da `user`, `role`, `signIn`, `signOut`, `can()` y `canArea()`. Al cambiar de usuario vacía toda la caché |

### 8.3 Estado de conexión por módulo

| Módulo | Comportamiento en modo API |
|---|---|
| Mis reservas | La comunidad consulta sus reservas y puede cancelar las que admite el backend. |
| Asesorías | La persona propone fecha y hora. Administración revisa la solicitud y confirma la programación. |
| Notificaciones | La campana y la bandeja permiten leer avisos y marcar todos como leídos. |
| Préstamos de tablets | La comunidad consulta disponibilidad y cancela reservas. El personal registra entregas y devoluciones, y consulta incidencias y firmas. |
| Actividades | Oculto mientras el backend carezca del módulo. |

## 9. Cómo correr el proyecto y convenciones

### 9.1 Comandos

```bash
npm install
npm run dev        # con backend (usa .env.development → http://localhost:8000/api/v1)
npm run dev:mock   # sin backend: todo con datos de demostración
npm run build      # verifica tipos (tsc -b) y compila en dist/
npm run preview    # sirve el build
```

El backend (Release 1.0) se levanta con Docker desde una carpeta fuera de OneDrive (p. ej. `C:\dev\BackEnd-Biblioteca-main`) con `docker compose up --build -d`. Los pasos completos y los usuarios demo están en el README.

### 9.2 Convenciones del equipo

- **Idioma:** textos, rutas y comentarios en español (`/mi-espacio`, `/biblioteca/reservas`); nombres de archivos, componentes y tipos en inglés (`MyRequestsPage`, `TabletLoan`).
- **Comentarios:** cada componente lleva una línea `/** … */` que dice qué hace y, si aplica, la historia o requisito (HU-xx, RFxx).
- **Colores:** solo con los tokens de `@theme` (`bg-brand-700`, `text-ink-soft`). Nunca hex en los componentes. Única excepción: las gráficas de Recharts (`EvolutionChart`, `StatisticsPage`), que reciben el hex directamente pero con los mismos valores de la paleta.
- **Estados:** siempre con `StatusBadge`; si aparece una etiqueta nueva, se agrega a su mapa.
- **Datos:** cada consulta nueva agrega su clave en `qk`; cada acción usa `useAction` con su mensaje y sus invalidaciones.
- **Conectar un módulo:** implementar su interfaz en `services/api/`, registrarlo en `services/api/index.ts` y actualizar la tabla de estado del README. Las páginas no se tocan.
- **Accesibilidad:** contraste AA de la paleta, foco visible, `Modal` con `<dialog>`, campos con etiqueta y error enlazados (`FormField`) y tablas que se adaptan al celular (`DataTable`).
- **Privacidad:** la disponibilidad pública de espacios nunca muestra datos de quien reservó.

## 10. Para comparar con la app móvil

Ambos clientes usan el catálogo publicado. El servicio `prestamo` corresponde a libros en Koha. El portal consulta las páginas `autoarchivo` y `condiciones-tablets`. La referencia visual compartida es la [paleta de la app](https://github.com/Marysa2006/biblioteca-upc-movil/blob/main/docs/paleta-colores.md).

| Código | Solicitud | Préstamo de tablet |
|---|---|---|
| PENDING | Pendiente | Reservado |
| APPROVED | Aprobada | Reservado |
| RESCHEDULE_PROPOSED | Nueva fecha propuesta | — |
| IN_PROGRESS | En curso | Entregado |
| OVERDUE | Vencida | Vencido |
| COMPLETED | Finalizada | Devuelto |
| REJECTED | Rechazada | — |
| CANCELLED | Cancelada | Cancelado |

La web toma de `/statistics/summary/` los usuarios únicos, uso por servicio, estados, tiempos de respuesta, calificaciones, asistentes por servicio y duración de préstamos de tablet. Para la tasa de finalización y las cancelaciones y rechazos usa el total del mismo periodo y filtros. La duración media se refiere a préstamos devueltos.

## 11. Pendientes y próximos pasos

- [ ] Autenticación institucional (SSO/LDAP) y retiro de `RoleSwitcher` y del usuario demo.
- [ ] Pasar a contenido administrable los textos fijos: reglamento, datos de contacto, sedes y tipos de usuario.
- [ ] Fotografías oficiales (portada y espacios) exportadas desde Figma.
- [ ] Meta del proyecto: que al terminar no quede **ningún dato de demostración**.
