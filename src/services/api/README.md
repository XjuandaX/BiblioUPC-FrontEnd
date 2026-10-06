# Implementación real (API)

Esta carpeta está vacía a propósito. Cuando el equipo de backend entregue la API:

1. Crear aquí un archivo por servicio (p. ej. `spacesService.ts`) que implemente la interfaz
   correspondiente de `../contracts/index.ts` usando `fetch`/axios.
2. Exportar un objeto `apiServices: Services` en `index.ts`.
3. En `../index.ts` cambiar `mockServices` por `apiServices` (o usar `VITE_USE_MOCKS=false`).

Las páginas y componentes no necesitan cambios.
