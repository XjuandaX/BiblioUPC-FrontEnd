# Validación de cuentas institucionales

## Despliegue

Publicar primero el backend con la migración `core.0013_user_pending_approval`. Ejecutar `python manage.py migrate` con la configuración de la base del entorno y después desplegar la web. Las cuentas existentes conservan su estado de acceso. La cola empieza con las altas no estudiantiles recibidas a partir de la migración y el despliegue del nuevo registro.

## Registro y revisión

`POST /api/v1/register/` normaliza el correo institucional a minúsculas y comprueba su unicidad entre todas las cuentas, incluidas las pendientes y desactivadas. El servidor responde con 400 si el correo ya está registrado. La restricción de unicidad en la base protege las altas concurrentes.

El tipo declarado en el formulario determina el flujo. Los estudiantes reciben acceso inmediato. Las cuentas docentes y administrativas se guardan en la tabla de usuarios con `pending_approval=true` e `is_active=false`. El registro responde con 201 y el perfil creado. La web lee `is_active` antes de intentar iniciar sesión. Con la contraseña correcta, el inicio de sesión de una cuenta pendiente devuelve 403 y un mensaje de espera.

En **Usuarios → Validar cuentas**, el administrador puede consultar el nombre, correo, identificación y tipo de cuenta en `GET /api/v1/users/pending/`. La lista se pagina por orden de inscripción. Tras comprobar la identidad y el vínculo institucional, el administrador confirma la activación. `POST /api/v1/users/{id}/approve/` cambia ambos indicadores en una sola operación y devuelve 204. Si otro administrador ya atendió la solicitud, devuelve 404. Desactivar una cuenta validada conserva su validación.

## Roles y permisos

El registro y la aprobación crean acceso a los servicios de la comunidad. El administrador puede asignar por separado el primer rol de una cuenta administrativa validada, cambiarlo entre facilitador y gestor de espacios o retirarlo. `PUT /api/v1/users/{id}/staff-role/` recibe el campo `role` con `facilitador`, `gestor_espacios` o `ninguno`. El cambio se aplica en una transacción. Las rutas de asignación y retiro existentes también protegen estudiantes, docentes y al administrador de la biblioteca.
