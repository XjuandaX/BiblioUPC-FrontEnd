import type { User } from '@/types'

/** Datos ficticios de demostración. */
export const mockUsers: User[] = [
  { id: 'u-est', name: 'Estudiante Demo', email: 'estudiante.demo@unicesar.edu.co', role: 'estudiante', program: 'Programa Demo A', campus: 'Sede Demo', active: true, phone: '+57 300 000 0001', areas: [], profileComplete: true },
  // Primer ingreso: muestra la pantalla "Completa tu perfil".
  { id: 'u-new', name: 'Estudiante Nuevo', email: 'estudiante.nuevo@unicesar.edu.co', role: 'estudiante', program: '', campus: '', active: true, areas: [], profileComplete: false },
  { id: 'u-e2', name: 'Usuario Ficticio Uno', email: 'usuario.uno@unicesar.edu.co', role: 'estudiante', program: 'Programa Demo C', campus: 'Sede Demo', active: true, areas: [], profileComplete: true },
  { id: 'u-e3', name: 'Usuario Ficticio Dos', email: 'usuario.dos@unicesar.edu.co', role: 'estudiante', program: 'Programa Demo A', campus: 'Sede Demo', active: true, areas: [], profileComplete: true },
  { id: 'u-e4', name: 'Usuario Ficticio Tres', email: 'usuario.tres@unicesar.edu.co', role: 'estudiante', program: 'Programa Demo B', campus: 'Sede Demo', active: true, areas: [], profileComplete: true },
  { id: 'u-e5', name: 'Usuario Ficticio Cuatro', email: 'usuario.cuatro@unicesar.edu.co', role: 'estudiante', program: 'Programa Demo D', campus: 'Sede Demo', active: false, areas: [], profileComplete: true },
  // Los facilitadores solo ven las áreas que el administrador les asigna.
  { id: 'u-fac', name: 'Facilitador Demo', email: 'facilitador.demo@unicesar.edu.co', role: 'facilitador', program: 'Biblioteca Demo', campus: 'Sede Demo', active: true, areas: ['asesorias', 'actividades', 'tablets'], profileComplete: true },
  { id: 'u-f2', name: 'Facilitador Ficticio Dos', email: 'facilitador.dos@unicesar.edu.co', role: 'facilitador', program: 'Biblioteca Demo', campus: 'Sede Demo', active: true, areas: ['espacios', 'capacitaciones', 'asesorias'], profileComplete: true },
  { id: 'u-adn', name: 'Administrador Demo', email: 'admin.demo@unicesar.edu.co', role: 'administrador', program: 'Biblioteca Demo', campus: 'Sede Demo', active: true, areas: [], profileComplete: true },
]

/** Usuario mock por rol, usado por el selector de rol de la demostración. */
export const demoUserByRole: Record<string, string> = {
  estudiante: 'u-est',
  facilitador: 'u-fac',
  administrador: 'u-adn',
}
