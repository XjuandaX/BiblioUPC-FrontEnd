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

### Con el backend
1. Levantar el backend (ver su README): `docker compose up` → http://localhost:8000/api/docs/
2. Crear un usuario: `docker compose exec web python manage.py createsuperuser`
3. En el admin de Django (http://localhost:8000/admin/) crear las **Líneas de formación** en este orden: *Búsqueda y recuperación de información*, *Normas de citación y referenciación*, *Gestores bibliográficos*, *Publicación científica* (el backend aún no las expone por API, el frontend asume ids 1 a 4).
4. `npm run dev` e iniciar sesión con ese usuario.

**Modo mixto:** con API real: login y sesión, perfil, servicios, contenidos, recursos, solicitud de capacitación, usuarios y roles y parámetros generales. Con datos de ejemplo: asesorías, espacios y reservas, bloqueos, notificaciones, préstamos de tablets (solicitud, entrega, devolución y vencidos), asesorías (agendar, cancelar, reprogramar, agenda e inasistencias), estadísticas, actividades y "Mis solicitudes" (el backend aún no tiene esos endpoints; los contratos en `src/services/contracts` ya están listos para conectarlos).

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
