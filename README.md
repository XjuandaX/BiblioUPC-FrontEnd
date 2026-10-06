# CRAI UPC — Frontend

Portal integrado de servicios de la Biblioteca (CRAI) de la Universidad Popular del Cesar.
**Avance de frontend con datos de demostración**: no hay backend, autenticación ni APIs reales.

## Ejecutar

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # compila y verifica tipos
```

## Stack

Vite · React 19 · TypeScript · React Router · Tailwind CSS 4 · TanStack Query · react-hook-form + zod · Recharts · date-fns · lucide-react.

## Demo por roles

Usa el selector **“Demo: …”** de la barra superior (o la pantalla `/login`) para cambiar de rol:
Visitante, Estudiante, Docente, Administrativo, Facilitador, Personal de Biblioteca y Administrador.
Los datos son ficticios y viven en memoria: se reinician al recargar.

Flujos completos para probar:
1. **Estudiante** → Capacitaciones → *Solicitar capacitación* → Mis solicitudes (queda *Pendiente*).
   Luego **Biblioteca** → Capacitaciones → *Aprobar*; vuelve a Estudiante y verás *Aprobada*.
2. **Estudiante** → Espacios → elegir franja → *Continuar con la reserva* → confirmar.
   **Biblioteca** → Reservas → aprobar/rechazar/modificar/cancelar. Un **bloqueo** cancela las reservas afectadas.
3. **Estudiante** → Asesorías → elegir tema y franja → agendar. **Facilitador** → Agenda → *Registrar resultado*.
4. **Administrador** → Contenidos, Usuarios y roles, Líneas de formación, Asesorías y jornadas, Espacios, Estadísticas.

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
