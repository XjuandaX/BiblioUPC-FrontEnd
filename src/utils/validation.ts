import { z } from 'zod'
import type { User } from '@/types'

/** Celular colombiano: 10 dígitos que empiezan por 3. Se aceptan espacios, guiones y el prefijo +57. */
export const normalizePhone = (value: string) => {
  const digits = value.replace(/[\s\-()]/g, '').replace(/^\+?57(?=3\d{9}$)/, '')
  return digits
}
export const isValidPhone = (value: string) => /^3\d{9}$/.test(normalizePhone(value))
export const PHONE_MESSAGE = 'Escribe un celular de 10 dígitos que empiece por 3 (p. ej. 300 123 4567).'
export const phoneSchema = z.string().trim().refine(isValidPhone, PHONE_MESSAGE)

export const INSTITUTIONAL_DOMAIN = '@unicesar.edu.co'
export const institutionalEmailSchema = z
  .string()
  .trim()
  .min(1, 'Escribe tu correo institucional.')
  .email('El correo no tiene un formato válido.')
  .refine((v) => v.toLowerCase().endsWith(INSTITUTIONAL_DOMAIN), `Usa tu correo institucional (${INSTITUTIONAL_DOMAIN}).`)

/** Los administrativos no son estudiantes: su perfil no lleva facultad, programa ni semestre. */
export const isAdministrative = (user: Pick<User, 'userType'> | null | undefined) => user?.userType === 'Administrativo'
