import type { User } from '@/types'

/** Datos ficticios de demostración. */
const baseUsers: Omit<User, "profileComplete">[] = [
  { id: 'u-est', name: 'Estudiante Demo', email: 'estudiante.demo@unicesar.edu.co', role: 'estudiante', program: 'Programa Demo A', campus: 'Sede Demo', active: true, phone: '+57 300 000 0001' },
  { id: 'u-doc', name: 'Docente Demo', email: 'docente.demo@unicesar.edu.co', role: 'docente', program: 'Facultad Demo B', campus: 'Sede Demo', active: true, phone: '+57 300 000 0002' },
  { id: 'u-adm', name: 'Administrativo Demo', email: 'administrativo.demo@unicesar.edu.co', role: 'administrativo', program: 'Dependencia Demo', campus: 'Sede Demo', active: true },
  { id: 'u-fac', name: 'Facilitador Demo', email: 'facilitador.demo@unicesar.edu.co', role: 'facilitador', program: 'CRAI Demo', campus: 'Sede Demo', active: true },
  { id: 'u-bib', name: 'Personal Biblioteca Demo', email: 'biblioteca.demo@unicesar.edu.co', role: 'biblioteca', program: 'CRAI Demo', campus: 'Sede Demo', active: true },
  { id: 'u-adn', name: 'Administrador Demo', email: 'admin.demo@unicesar.edu.co', role: 'administrador', program: 'CRAI Demo', campus: 'Sede Demo', active: true },
  { id: 'u-e2', name: 'Usuario Ficticio Uno', email: 'usuario.uno@unicesar.edu.co', role: 'estudiante', program: 'Programa Demo C', campus: 'Sede Demo', active: true },
  { id: 'u-e3', name: 'Usuario Ficticio Dos', email: 'usuario.dos@unicesar.edu.co', role: 'estudiante', program: 'Programa Demo A', campus: 'Sede Demo', active: true },
  { id: 'u-d2', name: 'Docente Ficticio Tres', email: 'docente.tres@unicesar.edu.co', role: 'docente', program: 'Facultad Demo C', campus: 'Sede Demo', active: false },
  { id: 'u-f2', name: 'Facilitador Ficticio Dos', email: 'facilitador.dos@unicesar.edu.co', role: 'facilitador', program: 'CRAI Demo', campus: 'Sede Demo', active: true },
]

/** El docente demo queda con el perfil incompleto para mostrar el flujo de primera vez (HU-06). */
export const mockUsers: User[] = baseUsers.map((x) => ({ ...x, profileComplete: x.id !== "u-doc" }))

/** Usuario mock por rol, usado por el selector de rol de la demostración. */
export const demoUserByRole: Record<string, string> = {
  estudiante: 'u-est',
  docente: 'u-doc',
  administrativo: 'u-adm',
  facilitador: 'u-fac',
  biblioteca: 'u-bib',
  administrador: 'u-adn',
}
