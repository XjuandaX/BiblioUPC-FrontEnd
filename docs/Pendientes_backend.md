# Pendientes para el backend (24 de noviembre de 2026)

Para: equipo de backend (repositorio `LibniT/BackEnd-Biblioteca`).
Desde: frontend web, después de conectar la versión 2.1.0.

El frontend ya usa todo lo de la 2.1.0 que nos enviaron (detalle al final). Lo que sigue son las tareas que dependen de ustedes, en orden de prioridad.

---

## 0. Urgente: las imágenes subidas no se ven en producción

**Qué pasa.** En el sitio desplegado no cargan las fotos de perfil, las fotos de los espacios ni las fotos de Inicio. El navegador recibe error en todas, y las tres fallan a la vez. Localmente sí se ven: la base local usa `DEBUG=True` y Django sirve `/media/`.

**Causa más probable** (según `config/settings_production.py`):
- Sin `STORAGE_BUCKET`, los archivos se guardan en el disco del servidor (`FileSystemStorage`).
- Con `DEBUG` apagado, Django no sirve `/media/`, así que cada URL de imagen responde 404.
- Además, Render borra ese disco en cada despliegue: los archivos se pierden aunque se sirvieran.

**Qué necesitamos:**
1. Configurar en Render las variables de Supabase Storage. El bucket debe ser **público**:
   - `STORAGE_BUCKET`
   - `STORAGE_ENDPOINT_URL`
   - `STORAGE_ACCESS_KEY_ID`
   - `STORAGE_SECRET_ACCESS_KEY`
   - `STORAGE_REGION`
   - `STORAGE_PUBLIC_DOMAIN`
2. Volver a desplegar y comprobar que, después de subir una foto, la URL que devuelve la API abre en el navegador sin sesión.
3. Las fotos subidas antes del cambio ya no existen en el servidor: hay que volver a subirlas. Si conviene, limpien los campos `photo`/`image` que apuntan a archivos inexistentes.

Mientras tanto, el frontend ya no muestra la imagen rota:
- foto de perfil: salen las iniciales;
- espacio: sale el marcador;
- portada: salen las fotos institucionales;
- *Fotos de Inicio*: dice que hay que volver a subir la imagen.

---

## 1. Novedades de préstamos de tablets: crear y gestionar (HU-24) — prioridad alta

**Qué pide la Biblioteca.** En *Gestión → Tablets → Novedades* el administrador quiere un CRUD: registrar una novedad a mano (un daño que se descubrió después, una pérdida, un accesorio que apareció), corregirla y retirarla.

**Qué hay hoy.** Solo `GET /tablets/incidents/` (lista con filtros `type`, `from`, `to`). Las novedades las crea el sistema (`OVERDUE`) o la devolución (`DAMAGE`, `MISSING_ACCESSORY`, `LATE_RETURN`). `POST /tablets/incidents/` responde **405**. El frontend no muestra el botón «Registrar novedad» hasta que exista el endpoint.

**Qué necesitamos.** Todo con el permiso `tablets.manage_loans`:

| Método y ruta | Cuerpo | Respuesta y reglas |
|---|---|---|
| `POST /tablets/incidents/` | `loan` (id del préstamo), `incident_type` (`DAMAGE`, `MISSING_ACCESSORY`, `LATE_RETURN`, `LOSS`, `OTHER`), `description` (obligatoria, hasta 1000 caracteres) | 201 con `IncidentSerializer`. `reported_by` = quien la registra. `OVERDUE` no se acepta a mano (400): es del sistema. Préstamo inexistente → 400 en `loan`. Sugerimos aceptarla solo en préstamos entregados, vencidos o devueltos (no en pendientes ni cancelados); confirmen la regla con la bibliotecóloga. |
| `GET /tablets/incidents/{id}/` | — | Detalle, igual que en la lista. |
| `PATCH /tablets/incidents/{id}/` | `incident_type` y/o `description` | Solo las registradas por el personal: las del sistema (`reported_by: null`) responden 400. Guarden `updated_at` y `updated_by`. |
| `POST /tablets/incidents/{id}/void/` | `reason` (obligatorio) | **Anular en lugar de borrar**, como los bloqueos de espacios: queda con `voided_at`, `void_reason` y `voided_by` para la auditoría. La lista no muestra las anuladas, salvo con `?include_voided=true`. Una anulada no se puede editar (400). |

También:

- Que el préstamo siga marcando `has_incident` según sus novedades **no anuladas** (el filtro `has_incident=true|false` de `tablets/manage/loans/` ya lo usamos).
- `search` en `GET /tablets/incidents/` (radicado `TB-12`, código de tablet, nombre del usuario o descripción) y la paginación con `page_size`, como en las demás listas.
- En cada novedad: `voided_at` y `updated_at`, y `can_edit` (true si la registró el personal y no está anulada) para que el frontend no tenga que deducirlo.
- ¿Se avisa por correo al usuario cuando se le registra una novedad? Si la Biblioteca lo quiere, un evento nuevo (`LOAN_INCIDENT`) con su plantilla.
- Pruebas y el esquema OpenAPI actualizado.

**Lo que hará el frontend cuando esté:** botón «Registrar novedad» arriba a la derecha (buscando el préstamo por radicado, código o usuario con `tablets/manage/loans/?search=`), clic en la fila para editar o anular con motivo, y un filtro «Mostrar anuladas».

---

## 2. Quitar la Hemeroteca y el Repositorio Institucional de los servicios — prioridad media

**Decisión de la Biblioteca:**

- La **Hemeroteca ya no se presta**: sale de la aplicación.
- El **Repositorio Institucional** deja de ser un servicio, pero sigue en *Recursos* (enlace al repositorio y guía de autoarchivo, que no cambian).

**Qué hizo el frontend.** Oculta los servicios con slug `hemeroteca` y `repositorio-institucional` (y la categoría `repositorio`) en el portal y en la administración de servicios, aunque el backend los publique. Quedan 4 servicios: tablets, espacios, asesorías y capacitaciones.

**Qué necesitamos:**

1. Quitar `hemeroteca` y `repositorio-institucional` del fixture `apps/portal/fixtures/portal_services.json` (y la categoría `repositorio` si ya no tiene servicios).
2. Una migración de datos que deje `is_published = false` en esos dos servicios en las bases que ya existen (local y Render), para que la app móvil tampoco los muestre.
3. `seed_spaces_demo` crea un **espacio** llamado «Hemeroteca». Si la Hemeroteca ya no existe como servicio, confirmen con la Biblioteca si ese espacio también sobra.

---

## 3. Módulos que el frontend retiró (no hay trabajo, solo para que lo sepan)

| Módulo | Qué pasó | Para el backend |
|---|---|---|
| **Actividades de la Biblioteca** | Se eliminó del frontend: Inicio, la página Actividades, el perfil y la gestión. Nunca existió en el backend ni en la app móvil. | Nada. Si aparece en algún plan o documento, se puede quitar. |
| **Recursos académicos** (HU-03, gestión) | Se retiró la pantalla de gestión y la lista. *Recursos* queda con el catálogo Koha, el repositorio, el sitio de la Universidad, el Vortal y las **guías** (HU-29). | El frontend ya no usa `/portal/resources/` ni `/portal/manage/resource-categories/` y `/portal/manage/resources/`. Pueden dejarlos o retirarlos; avísennos si los retiran. |

---

## 4. Lo que preguntaron en su mensaje («pendientes de antes que no he verificado»)

| Punto | Estado en el frontend |
|---|---|
| La página pública de tablets llamaba a `tablets/manage/` y recibía 403 | **Corregido.** El resumen del inventario solo se pide si la sesión tiene `tablets.manage_loans` (en `/me/access/`). El resto ve la disponibilidad del día (`tablets/availability/`) y, sin sesión, la invitación a iniciar sesión. Probado: el facilitador ya no hace la llamada que daba 403. |
| Ocultar como disponibles los días que ya pasaron | **Ya estaba.** Calendario de espacios: los días anteriores y las franjas de hoy que ya empezaron salen «No disponible». Fecha mínima: tablets desde hoy (hasta 7 días), reservas desde hoy, asesorías y capacitaciones desde mañana. La anticipación real (`min-notice-days`) la valida el backend y el portal muestra su mensaje. |

---

## 5. Opcional (mejoraría la experiencia)

- **Límites de los formularios sin sesión de administrador.** Los formularios de la comunidad no pueden leer `config/parameters/` (es de administración), así que mostramos el mensaje de error del backend. Un `GET /config/public-limits/` sin permisos con `min-notice-days`, `training-max-participants`, `advisory-max-group`, `tablet-max-days-ahead` y `tablet-max-loan-hours` nos dejaría mostrar los límites antes de enviar.
- **Roles anteriores.** Con la 2.0.0 en `main` ya llegan los códigos de rol. El frontend aún traduce los nombres viejos («Personal autorizado»…) por compatibilidad. Confírmennos que Render ya corrió `restructure_roles` y lo quitamos.

---

## Lo que el frontend ya conectó de la 2.1.0

Probado contra el backend local en `e8555ba` (2.1.0, con `migrate` y `backfill_usage --refresh`):

| Punto de su mensaje | Endpoint | Resultado |
|---|---|---|
| 1. `accept_terms` en capacitación y reserva | `POST trainings/requests/`, `POST spaces/reservations/` | Sin él, 400; con él, 201. El formulario pide aceptar los términos. |
| 2. Foto de perfil | `PATCH /me/` multipart `photo`; `photo` vacío la quita | 200 con la URL; se dejó el `localStorage` y se borran las fotos que quedaban guardadas en el navegador. |
| 3. Parámetros de correo | `email-sender-name`, `email-reply-to` (se crea si no existe, tipo `STRING`), `email-signature` | En *Parámetros generales → Correo institucional*. Sin logo (texto plano). |
| 6. Perfil: sede, facultad y cargo | `PATCH /me/` `campus`, `faculty` (también en `department`), `position` | Cargo solo para el personal. |
| 7. «Tus datos», novedades y recursos de apoyo | `contact_phone`, `campus`, `education_level`, `faculty`, `program`, `semester`; `notes`; `support_resources` y `additional_requirements` | En las cuatro solicitudes, prellenado del perfil. Máximo 25 participantes en capacitación. |
| 8. Calificar la capacitación | `POST trainings/requests/{id}/rate/` | En *Mis solicitudes*, igual que la asesoría (409 si no ha terminado). |
| 9. Administración | `portal/manage/services/` y `service-categories/`, `portal/manage/guides/` (PDF multipart), `portal/manage/home-photos/` (+ `reorder/`), `users/{id}/permissions/` | Páginas nuevas: *Portal → Servicios del portal, Guías y Fotos de Inicio*; *Usuarios y permisos → Permisos*. Las guías publicadas salen en *Recursos* y las fotos en el carrusel de *Inicio*. |
| 10. Estadísticas | `by_campus`, `by_topic`, `by_weekday`, `response_hours`, `tablet_loans`, `average_rating`, `rated`, `attendees`, `attendees_by_service`; filtros `campus` y `department` | Sección «Calidad y atención» y filtros por sede y facultad. |
| Condiciones de tablets | `GET portal/contents/condiciones-tablets/` | Si está publicada, se muestra su texto (una condición por línea); con 404, el texto de respaldo. |

Aún **no** conectado (no estaba en su mensaje; lo hacemos en la siguiente ronda si la Biblioteca lo pide): asistencia a mano (`attendance/{id}/manual/`), constancia de la tablet en la entrega (`format_condition`, `signature`) y los campos nuevos del inventario (`device_type`, `brand`, `asset_value`).
