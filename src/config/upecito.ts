import type { UpecitoExpression, UpecitoPose } from '@/components/upecito/Upecito'

export interface TourStep {
  /** Valor de `data-upecito` del elemento que se resalta; sin él, Upecito explica sin señalar nada. */
  target?: string
  text: string
  expression?: UpecitoExpression
  pose?: UpecitoPose
  /** Solo para visitantes (sin sesión) o solo para usuarios con sesión. Sin valor: para todos. */
  audience?: 'visitante' | 'usuario'
}

export interface Tour {
  id: string
  steps: TourStep[]
}

const LOGIN_HINT = 'Para hacer la solicitud necesitas iniciar sesión con tu cuenta institucional. El botón está arriba a la derecha.'

/**
 * Ayuda de Upecito por ruta. Es opcional: Upecito queda fijo en la esquina y explica la página
 * solo cuando la persona lo abre. Las rutas sin entrada usan `defaultTour`.
 */
export const upecitoTours: Record<string, Tour> = {
  '/': {
    id: 'inicio',
    steps: [
      { text: '¡Hola! Soy Upecito, la mascota de la UPC. Te ayudo a moverte por BiblioUPC, el portal de la Biblioteca.', expression: 'feliz', pose: 'saludo' },
      { text: 'Con el buscador de arriba encuentras libros, artículos, tesis y revistas. Primero elige dónde buscar y luego escribe lo que necesitas.', expression: 'pensando', pose: 'senala' },
      { text: 'Más abajo están los servicios, los recursos y las próximas actividades. Toca cualquiera para ver los detalles.', expression: 'feliz' },
      { audience: 'visitante', text: 'Para reservar espacios, pedir tablets o agendar asesorías, inicia sesión con tu cuenta institucional.', expression: 'pensando' },
      { audience: 'usuario', text: 'Tus solicitudes, reservas y notificaciones están en Mi espacio, en el menú de arriba.', expression: 'pensando' },
      { text: 'Si tienes dudas, búscame en esta esquina: en cada página te explico lo que puedes hacer.', expression: 'guino' },
    ],
  },
  '/servicios': {
    id: 'servicios',
    steps: [
      { text: 'Aquí están todos los servicios de la Biblioteca: qué es cada uno, para quién es, cómo se solicita y en qué horario.', expression: 'feliz', pose: 'saludo' },
      { text: 'Entra a un servicio para ver sus detalles o hacer tu solicitud.', expression: 'pensando', pose: 'senala' },
      { audience: 'visitante', text: LOGIN_HINT, expression: 'guino' },
    ],
  },
  '/recursos': {
    id: 'recursos',
    steps: [
      { text: 'Aquí reunimos los recursos académicos de la Universidad en un solo lugar.', expression: 'feliz', pose: 'saludo' },
      { text: 'En el catálogo Koha buscas los libros de la Biblioteca. En el Repositorio Institucional están los trabajos de grado y la producción académica de la UPC.', expression: 'pensando', pose: 'senala' },
      { text: 'Más abajo están las bases de datos. Usa su buscador para encontrar una por nombre.', expression: 'guino' },
    ],
  },
  '/actividades': {
    id: 'actividades',
    steps: [
      { text: 'Aquí ves los talleres, charlas y encuentros que organiza la Biblioteca.', expression: 'feliz', pose: 'saludo' },
      { text: 'Primero aparecen las próximas actividades con su fecha, hora y lugar. Más abajo está el historial de las que ya se hicieron.', expression: 'pensando', pose: 'senala' },
      { text: 'Toca una actividad para ver toda su información.', expression: 'guino' },
    ],
  },
  '/capacitaciones': {
    id: 'capacitaciones',
    steps: [
      { text: 'La Biblioteca capacita a grupos, cursos y semilleros para buscar, usar y citar información académica.', expression: 'feliz', pose: 'saludo' },
      { text: 'Revisa las líneas de formación para elegir el tema que más le sirve a tu grupo.', expression: 'pensando', pose: 'senala' },
      { audience: 'visitante', text: 'Para solicitar una capacitación necesitas iniciar sesión con tu cuenta institucional.', expression: 'guino' },
      { audience: 'usuario', text: 'Llena el formulario con la modalidad, la fecha y el objetivo. El equipo te responde en Mis solicitudes.', expression: 'guino' },
    ],
  },
  '/autoarchivo': {
    id: 'autoarchivo',
    steps: [
      { text: 'Aquí aprendes a depositar tu trabajo de grado o tu producción académica en el Repositorio Institucional.', expression: 'feliz', pose: 'saludo' },
      { text: 'La guía explica los requisitos, los formatos aceptados y los metadatos que debes llenar. Léela antes de subir tu archivo.', expression: 'pensando', pose: 'senala' },
      { text: 'Si te queda alguna duda, al final de la página encuentras cómo pedir ayuda.', expression: 'guino' },
    ],
  },
  '/asesorias': {
    id: 'asesorias',
    steps: [
      { text: 'Aquí agendas una asesoría personalizada con el equipo de la Biblioteca para tu investigación o tus búsquedas.', expression: 'feliz', pose: 'saludo' },
      { text: 'Son tres pasos: elige la temática, escoge un bloque libre en el calendario (puedes verlo por semana o por mes) y completa los detalles de la cita.', expression: 'pensando', pose: 'senala' },
      { audience: 'visitante', text: 'Puedes revisar la disponibilidad sin cuenta, pero para confirmar la cita debes iniciar sesión.', expression: 'guino' },
      { audience: 'usuario', text: 'Cuando agendes, la cita aparece en Mis solicitudes y te aviso en la campana de notificaciones.', expression: 'guino' },
    ],
  },
  '/espacios': {
    id: 'espacios',
    steps: [
      { text: 'Aquí reservas espacios para estudiar en grupo, trabajar en equipo o hacer eventos académicos.', expression: 'feliz', pose: 'saludo' },
      { text: 'Selecciona un espacio y revisa su disponibilidad en el calendario, por semana o por mes. Luego toca «Continuar con la reserva».', expression: 'pensando', pose: 'senala' },
      { audience: 'visitante', text: 'Para reservar necesitas iniciar sesión con tu cuenta institucional.', expression: 'guino' },
    ],
  },
  '/tablets': {
    id: 'tablets',
    steps: [
      { text: 'La Biblioteca presta tablets para leer, investigar y estudiar dentro del campus.', expression: 'feliz', pose: 'saludo' },
      { text: 'Aquí ves cuántos equipos hay disponibles y las condiciones del préstamo. Léelas antes de pedir uno.', expression: 'pensando', pose: 'senala' },
      { text: 'Cuando estés listo, toca «Solicitar una tablet».', expression: 'guino' },
      { audience: 'visitante', text: LOGIN_HINT, expression: 'pensando' },
    ],
  },
  '/mi-espacio': {
    id: 'bienvenida',
    steps: [
      { text: '¡Hola! Soy Upecito y te doy la bienvenida a BiblioUPC. En Mi espacio están tu perfil, tus solicitudes, tus reservas y tus notificaciones.', expression: 'feliz', pose: 'saludo' },
      { text: 'Completa los datos de tu perfil que no trae el sistema institucional. Más abajo verás tu actividad reciente.', expression: 'pensando', pose: 'senala' },
      { text: 'Cuando uses un servicio y tengas dudas, búscame en esta esquina.', expression: 'guino' },
    ],
  },
  '/mi-espacio/solicitudes': {
    id: 'mis-solicitudes',
    steps: [
      { text: 'Aquí sigues todas tus solicitudes: capacitaciones, asesorías, reservas y préstamos de tablets.', expression: 'feliz', pose: 'saludo' },
      { text: 'Cada solicitud muestra su estado. Si ya no la necesitas, puedes cancelarla desde aquí.', expression: 'pensando', pose: 'senala' },
    ],
  },
  '/mi-espacio/reservas': {
    id: 'mis-reservas',
    steps: [
      { text: 'Aquí ves los espacios que reservaste, con su fecha y su horario.', expression: 'feliz', pose: 'saludo' },
      { text: 'Si no vas a usar un espacio, cancela la reserva para que otra persona pueda aprovecharlo.', expression: 'guino' },
    ],
  },
  '/mi-espacio/notificaciones': {
    id: 'notificaciones',
    steps: [
      { text: 'Aquí te aviso cuando creas, se aprueba o se cancela una solicitud. También te llega un correo.', expression: 'feliz', pose: 'saludo' },
    ],
  },
  '/mi-espacio/reservar': {
    id: 'reservar-espacio',
    steps: [
      { target: 'espacio', text: 'Te acompaño en tu reserva. Primero elige el espacio: cada tarjeta muestra su capacidad y lo que incluye.', expression: 'feliz', pose: 'saludo' },
      { target: 'horario', text: 'Escoge la fecha y luego una franja verde. Las oscuras ya están reservadas y las grises no están disponibles.', expression: 'pensando', pose: 'senala' },
      { target: 'detalles', text: 'Cuenta el propósito y cuántas personas asistirán. Cuando la Biblioteca revise tu solicitud, te aviso en la campana de notificaciones.', expression: 'guino' },
    ],
  },
  '/mi-espacio/tablet': {
    id: 'solicitar-tablet',
    steps: [
      { target: 'fecha', text: 'Elige la fecha y una franja. Te muestro cuántas tablets quedan libres en cada una.', expression: 'feliz', pose: 'saludo' },
      { target: 'condiciones', text: 'Lee las condiciones: la tablet se usa dentro del campus y se devuelve el mismo día.', expression: 'pensando', pose: 'senala' },
      { target: 'confirmar', text: 'Acepta las condiciones y reserva. Luego retírala en el mostrador con tu carné.', expression: 'guino' },
    ],
  },
  '/mi-espacio/capacitacion/nueva': {
    id: 'solicitar-capacitacion',
    steps: [
      { text: 'Con este formulario pides una capacitación de la Biblioteca para tu grupo, asignatura o dependencia. Pueden pedirla estudiantes, docentes y administrativos.', expression: 'feliz', pose: 'saludo' },
      { target: 'formulario', text: 'Elige la modalidad, la línea de formación, la fecha y la hora, y cuéntanos el objetivo. El equipo te responde en Mis solicitudes.', expression: 'pensando', pose: 'senala' },
    ],
  },
}

/** Ayuda general para las páginas que no tienen una explicación propia. */
export const defaultTour: Tour = {
  id: 'general',
  steps: [
    { text: '¡Hola! Soy Upecito, la mascota de la UPC. Usa el menú de arriba para ir a los servicios, los recursos y las actividades de la Biblioteca.', expression: 'feliz', pose: 'saludo' },
    { text: 'En cada página puedes tocarme para que te explique lo que puedes hacer allí.', expression: 'guino' },
  ],
}
