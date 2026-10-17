/**
 * URL base de la API del backend (p. ej. http://localhost:8000/api/v1).
 * - `npm run dev`      → usa `.env.development` (modo API: backend real + datos de ejemplo donde falte).
 * - `npm run dev:mock` → sin backend: todo con datos de ejemplo.
 */
export const API_URL: string | undefined = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '')

/** true cuando el frontend está conectado al backend. */
export const apiMode = !!API_URL
