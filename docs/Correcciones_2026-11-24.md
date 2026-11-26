# Correcciones del 24 de noviembre de 2026

Qué se cambió en el frontend web, cómo funciona la agenda de asesorías y qué queda pendiente. Las tareas del backend están en [`Pendientes_backend.md`](Pendientes_backend.md).

**Repositorios revisados.** El backend publicó la **2.1.0** (`main` b708755, PR #29; `develop` e8555ba). Se trajo a los dos clones locales, se aplicaron las migraciones y se corrió `backfill_usage --refresh`. El `main` del frontend no tenía cambios de otras personas.

---

## Página principal

- **Tarjeta de la aplicación móvil rediseñada.** Es más amplia y una línea a unos 75° (con una franja lima) separa dos zonas:
  - **Verde, a la izquierda:** «Aplicación móvil · Android», el título, la explicación, los tres pasos y el botón de descarga.
  - **Blanca, a la derecha:** «¡Escanea aquí!», el código QR y, abajo a la derecha del código, **Upecito señalándolo** (la ilustración que enviaste).
  - En el celular las dos zonas se apilan.
- **Logo de Android.** No dibujé el robot de Android: es una marca de Google. La tarjeta tiene un espacio para el logo oficial. Basta con guardarlo como `public/android-head.svg` (se descarga del sitio de marca de Android, con su licencia) y aparece solo. Mientras no esté, se ve un ícono de celular.
- **«Próximas actividades» se eliminó** del final de la página.
- **Fotos de la portada.** Si la Biblioteca publica fotos en *Fotos de Inicio* (punto 9 del backend), el carrusel las usa. Si no hay ninguna, siguen las tres imágenes de siempre.

## Servicios

- **Panel de «inicia sesión» con Upecito.** En Capacitaciones, Asesorías, Reserva de espacios y Préstamo de tablets, sin sesión, donde va el formulario aparece Upecito con la lupa. Su globo dice: «¡Alto ahí! Primero necesito saber quién eres», con los botones **Iniciar sesión** y **Crear cuenta**. Al entrar, la persona vuelve a la misma página.
- **Hemeroteca:** ya no aparece en la aplicación.
- **Repositorio Institucional:** ya no aparece como servicio, pero **sigue en Recursos** (enlace y guía de autoarchivo). Quedan **4 tarjetas**: tablets, espacios, asesorías y capacitaciones.
- **«Ver servicio» con el color de cada servicio**, en Inicio y en Servicios: capacitaciones violeta, asesorías azul, espacios lima y tablets rojo. El pie «Inicia sesión para acceder» usa el mismo color.

> El backend todavía publica la Hemeroteca y el Repositorio como servicios. El frontend los oculta igual, y se le pidió al backend quitarlos de sus datos (para que la app móvil tampoco los muestre).

## Actividades: eliminado

Se borró el módulo completo:

- la sección *Actividades* del panel de administración, con su permiso de área;
- «Próximas actividades» en Inicio;
- la página pública *Actividades* y su enlace en el menú;
- «Próximas actividades» en el perfil del usuario;
- los datos de ejemplo, la lista de lugares, los servicios y los tipos;
- los textos de Upecito que las mencionaban.

«Mi actividad» del perfil se conserva: no es este módulo, son los últimos cambios de estado de las solicitudes de la persona.

## Gestión

### Agenda de asesorías: cómo funciona

Desde noviembre las asesorías **no tienen franjas fijas**: son una solicitud que la Biblioteca aprueba poniéndole fecha.

1. **El usuario la pide** en *Asesorías*: tema, modalidad, la fecha y hora que prefiere, qué necesita, sus datos y su grupo. Queda **Pendiente**.
2. **El administrador la decide** en *Administración → Solicitudes de asesoría*:
   - **Aprobar:** fecha, hora de inicio, hora de fin (opcional; si no, dura 60 min), el **facilitador** que la atiende (si lo deja vacío, la atiende el mismo administrador) y el **enlace** si es virtual. El backend no deja aprobarla si ese facilitador ya tiene otra asesoría a esa hora.
   - **Rechazar** o **cancelar**, siempre con motivo.
3. **La asesoría aparece en la agenda de quien la atiende** (*Operación → Agenda de asesorías*). Desde ahí:
   - Ve la agenda por semana o por mes, y debajo una lista con filtros (estado, periodo, tema, modalidad).
   - Al abrir una cita ve al solicitante, el grupo y sus integrantes, la necesidad, el programa y semestre, la asignatura y el enlace virtual.
   - Muestra el **QR de asistencia** para que los asistentes lo escaneen. Vale desde la hora de inicio y durante 4 horas.
   - Registra **asistió / no asistió** y sus notas, desde la hora de inicio, y puede corregirlo después.
   - Ve, sin poder cambiarla, la **calificación** que dio el usuario.
4. **El usuario**, en *Mis solicitudes*:
   - **reprograma**: se cancela la solicitud y se crea otra Pendiente con la nueva fecha deseada;
   - **cancela**: la pendiente en cualquier momento; la aprobada hasta 24 h antes;
   - **califica** de 1 a 5, una sola vez, cuando ya terminó y asistió.
   - Recibe recordatorios por correo 3 días y 1 día antes.

**Quién hace qué:**

| | Administrador | Facilitador |
|---|---|---|
| Aprobar, rechazar o cancelar solicitudes; temas de asesoría | Sí (*Solicitudes de asesoría*) | No |
| Ver su agenda, abrir el detalle y el enlace | Sí, las que se asignó a sí mismo | Sí, las que le asignaron |
| Mostrar el QR y registrar la asistencia | Sí | Sí |
| Calificar | No: califica el usuario | No |

### Novedades

En el sidebar, *Novedades* está dentro de *Tablets*: son las novedades de los **préstamos de tablets** (daños, accesorios faltantes, pérdidas, vencimientos). **El backend no tiene cómo crearlas, editarlas ni retirarlas desde la app**: solo las lista. Las crea solo, al vencerse un préstamo o al registrar una devolución con novedad (`POST /tablets/incidents/` responde 405). Por eso no puse un botón que no funcionaría. La tarea completa quedó asignada al backend en [`Pendientes_backend.md`](Pendientes_backend.md), sección 1, con los campos, las reglas y lo que hará el frontend. Cuando lo publiquen, se agrega el botón «Registrar novedad» arriba a la derecha y la edición.

> El backend también llama «novedades» a los **contenidos del portal** (avisos y noticias, permiso `portal.manage_content`). Ese CRUD sí existe en el backend, y en el frontend hay una página que hoy no está en el menú. Si te referías a eso, se puede habilitar.

### Recursos académicos: eliminado

Se quitó *Administración → Recursos académicos* con su lista, sus datos de ejemplo y sus servicios. *Recursos* queda con el catálogo Koha, el Repositorio Institucional, el sitio de la Universidad y el Vortal, y debajo, cuando la Biblioteca las publique, las **guías de la biblioteca**.

---

## Mensaje del backend

| # | Punto | Qué se hizo |
|---|---|---|
| 1 | **Urgente:** `accept_terms: true` en capacitación y reserva | Hecho. Los dos formularios tienen la casilla «Acepto los términos del servicio y el tratamiento de mis datos personales» y la envían. Probado: sin ella el backend responde 400, con ella 201. |
| 2 | Foto de perfil en el backend | Hecho. Se sube con `PATCH /me/` (JPG, PNG o WEBP de hasta 5 MB) y se puede quitar. Se dejó el `localStorage`: las fotos viejas del navegador se borran. Sale en el perfil, la barra y el menú de gestión. |
| 3 | Parámetros de correo | Hecho. *Parámetros generales → Correo institucional*: nombre del remitente, «Responder a» y firma. El logo no aplica. |
| 4 | Tablets de prueba en Render | Nada que hacer: dejan de mostrarse solas cuando la Biblioteca cargue el inventario. |
| 5 | Notificaciones e historial | Nada que hacer: el frontend ya los consumía (era la versión vieja de Render). |
| 6 | Perfil: sede, facultad y cargo | Hecho. Sede para todos; cargo solo para el personal (sale en la constancia de tablets). |
| 7 | «Tus datos», novedades y recursos de apoyo | Hecho. «Tus datos» (celular, sede, nivel, facultad, programa, semestre), prellenado del perfil, en **capacitación, reserva y tablet**; la asesoría ya los pedía y ahora suma la sede. Novedades en capacitación, asesoría y reserva. Recursos de apoyo en la reserva (portátil, HDMI, cable de red, mouse, marcadores). La capacitación admite hasta 25 participantes. |
| 8 | Calificar la capacitación | Hecho, en *Mis solicitudes*, igual que la asesoría: cuando está Finalizada, 1 a 5 estrellas y comentario, una sola vez. |
| 9 | Administrar servicios, guías, fotos de Inicio y permisos por persona | Hecho. Menú nuevo *Administración → Portal* con tres páginas:<br>• **Servicios del portal:** crear y editar; publicar u ocultar; marcar como no disponible (no se borran).<br>• **Guías:** escritas, con enlace o con PDF de hasta 10 MB; por sede; publicadas o en borrador.<br>• **Fotos de Inicio:** hasta 5 publicadas, con orden y descripción para el lector de pantalla.<br>En *Usuarios y permisos*, el botón **Permisos** da a un facilitador o gestor permisos adicionales: novedades y contenidos del portal, fotos de Inicio y parámetros generales. Esos menús le aparecen a quien tenga el permiso. |
| 10 | Estadísticas nuevas y filtros | Hecho. Filtros **Sede** y **Facultad**: la facultad acota la lista de programas, y la exportación a Excel y PDF usa los mismos filtros. Sección **Calidad y atención**: calificación promedio, asistentes, tiempo de respuesta, duración de los préstamos de tablet, y series por sede, temática, día de la semana y asistentes por servicio. |
| — | La página de tablets llamaba a `tablets/manage/` y daba 403 | Corregido. Solo se llama si la sesión tiene el permiso `tablets.manage_loans`. |
| — | Ocultar como disponibles los días pasados | Ya estaba hecho. Lo verifiqué: los días y franjas que ya pasaron salen «No disponible» y las fechas mínimas de los formularios no dejan elegir el pasado. |

Además, las **condiciones del préstamo de tablets** se leen de la página `condiciones-tablets` del portal cuando la Biblioteca la publique. Mientras siga en borrador, se ve el texto de siempre.

**No se conectó** en esta ronda, porque no estaba en el mensaje: asistencia registrada a mano, firma y estado del formato en la entrega de la tablet, y los campos nuevos del inventario (tipo, marca, valor). Quedan listados para la próxima.

## Verificación

- `npm run build`: compila sin errores de tipos.
- Prueba contra el backend local 2.1.0 con los mismos datos que envía el portal, todas con la respuesta esperada:
  - capacitación y reserva: 400 sin `accept_terms`, 201 con él;
  - 26 participantes: 400 con el mensaje del backend;
  - calificar antes de terminar: 409;
  - foto: subir y quitar;
  - parámetros de correo, servicios, guía con PDF, foto de Inicio y su orden, permisos adicionales (y 400 a quien no tiene rol), estadísticas con sede y facultad;
  - `tablets/manage/`: 403 para el facilitador, 200 para el administrador.
- Los datos de prueba se cancelaron o se devolvieron a su valor en la base local.
- Revisé en capturas la tarjeta de la app, las tarjetas de servicio y el panel de Upecito.

## Para desplegar

El frontend necesita el backend **2.1.0 en Render**. Con una versión anterior:

- la capacitación y la reserva funcionan, porque un campo de más se ignora;
- pero las páginas nuevas (servicios, guías, fotos, permisos) y la foto de perfil fallarán.

Al desplegar el backend: `migrate` y después `python manage.py backfill_usage --refresh` una vez.
