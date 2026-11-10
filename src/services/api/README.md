# Implementación real (API)

Aquí vive la conexión con el backend Django (`VITE_API_URL`, ver `.env.development`).

- `http.ts`: cliente (JWT, renovación del token, errores en español, paginación).
- `roleMapping.ts`: traduce los roles del backend al modelo del frontend (rol + áreas) con el esquema de tres roles: `administrador`, `facilitador` y `gestor_espacios` (por `code` o por nombre; los nombres anteriores se traducen al rol nuevo).
- `*Service.ts`: un archivo por servicio ya disponible en el backend.
- `index.ts`: **modo mixto**. Lo que no está aquí sigue saliendo de `../mock`.

Para conectar otro módulo (asesorías, espacios, tablets…): implementar su interfaz de `../contracts` en un archivo nuevo y agregarlo a `index.ts`.
