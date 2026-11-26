import { useEffect, useState, type ImgHTMLAttributes, type ReactNode } from 'react'

/**
 * Imagen subida al servidor (foto de perfil, de un espacio o de Inicio). Si el archivo no carga (p. ej. el servidor
 * no lo encuentra), muestra `fallback` en lugar del ícono roto y el texto alternativo del navegador.
 */
export function SafeImage({ src, fallback, ...rest }: ImgHTMLAttributes<HTMLImageElement> & { src?: string; fallback: ReactNode }) {
  const [failed, setFailed] = useState(false)
  // Una imagen nueva se vuelve a intentar.
  useEffect(() => setFailed(false), [src])
  if (!src || failed) return <>{fallback}</>
  return <img {...rest} src={src} onError={() => setFailed(true)} />
}
