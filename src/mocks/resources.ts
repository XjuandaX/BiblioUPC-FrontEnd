/** Guía de autoarchivo de ejemplo (HU-11). En modo API sale del contenido `autoarchivo` del backend. */
export const mockSelfArchiveGuide = {
  title: 'Guía de autoarchivo en el Repositorio Institucional (ejemplo)',
  body: `1. Prepara tu documento final en PDF/A, sin contraseña y con las firmas de aprobación.
2. Reúne los metadatos: título, autores, director, programa, año, resumen y palabras clave (español e inglés).
3. Firma la licencia de uso y autorización de publicación.
4. Ingresa al Repositorio Institucional con tu cuenta, elige la colección de tu programa y carga el archivo.
5. La Biblioteca revisa el depósito y te avisa por correo cuando quede publicado.

Formatos aceptados: PDF/A para el documento; ZIP para anexos (máximo 100 MB).`,
  updatedAt: new Date().toISOString(),
}
