import type { User } from '@/types'

/** Usuarios de muestra. */
export const mockUsers: User[] = [
  { id: 'u-est', name: 'Valentina Ríos Mendoza', email: 'estudiante.demo@unicesar.edu.co', role: 'estudiante', program: 'Ingeniería de Sistemas', campus: 'Sede Valledupar', active: true, phone: '+57 300 000 0001', areas: [], profileComplete: true },
  // Primer ingreso: muestra la pantalla "Completa tu perfil".
  { id: 'u-new', name: 'Camilo Andrés Torres', email: 'estudiante.nuevo@unicesar.edu.co', role: 'estudiante', program: '', campus: '', active: true, areas: [], profileComplete: false },
  { id: 'u-e2', name: 'Laura Sofía Peña', email: 'usuario.uno@unicesar.edu.co', role: 'estudiante', program: 'Enfermería', campus: 'Sede Valledupar', active: true, areas: [], profileComplete: true },
  { id: 'u-e3', name: 'Daniel Felipe Orozco', email: 'usuario.dos@unicesar.edu.co', role: 'estudiante', program: 'Ingeniería de Sistemas', campus: 'Sede Valledupar', active: true, areas: [], profileComplete: true },
  { id: 'u-e4', name: 'María Camila Pacheco', email: 'usuario.tres@unicesar.edu.co', role: 'estudiante', program: 'Derecho', campus: 'Sede Valledupar', active: true, areas: [], profileComplete: true },
  { id: 'u-e5', name: 'Santiago Rangel Arzuaga', email: 'usuario.cuatro@unicesar.edu.co', role: 'estudiante', program: 'Contaduría Pública', campus: 'Sede Valledupar', active: false, areas: [], profileComplete: true },
  // Los facilitadores solo ven las áreas que el administrador les asigna.
  { id: 'u-fac', name: 'Andrés Quintero', email: 'facilitador.demo@unicesar.edu.co', role: 'facilitador', program: 'Biblioteca', campus: 'Sede Valledupar', active: true, areas: ['asesorias', 'actividades', 'tablets'], profileComplete: true },
  { id: 'u-f2', name: 'Marcela Rojas Villero', email: 'facilitador.dos@unicesar.edu.co', role: 'facilitador', program: 'Biblioteca', campus: 'Sede Valledupar', active: true, areas: ['espacios', 'capacitaciones', 'asesorias'], profileComplete: true },
  { id: 'u-f3', name: 'Julián Mejía Cuello', email: 'julian.mejia@unicesar.edu.co', role: 'facilitador', program: 'Biblioteca', campus: 'Sede Valledupar', active: true, areas: ['asesorias', 'capacitaciones'], profileComplete: true },
  { id: 'u-f4', name: 'Natalia Barros Daza', email: 'natalia.barros@unicesar.edu.co', role: 'facilitador', program: 'Biblioteca', campus: 'Sede Valledupar', active: true, areas: ['asesorias', 'tablets'], profileComplete: true },
  { id: 'u-e6', name: 'Sebastián Maestre Lacouture', email: 'sebastian.maestre@unicesar.edu.co', role: 'estudiante', program: 'Medicina', campus: 'Sede Valledupar', active: true, areas: [], profileComplete: true },
  { id: 'u-e7', name: 'Isabella Cuello Zuleta', email: 'isabella.cuello@unicesar.edu.co', role: 'estudiante', program: 'Psicología', campus: 'Sede Valledupar', active: true, areas: [], profileComplete: true },
  { id: 'u-e8', name: 'Mateo Fuentes Ariza', email: 'mateo.fuentes@unicesar.edu.co', role: 'estudiante', program: 'Administración de Empresas', campus: 'Sede Valledupar', active: true, areas: [], profileComplete: true },
  { id: 'u-e9', name: 'Karen Dayana Molina', email: 'karen.molina@unicesar.edu.co', role: 'estudiante', program: 'Licenciatura en Matemáticas', campus: 'Sede Valledupar', active: true, areas: [], profileComplete: true },
  { id: 'u-adn', name: 'Carolina Martínez', email: 'admin.demo@unicesar.edu.co', role: 'administrador', program: 'Biblioteca', campus: 'Sede Valledupar', active: true, areas: [], profileComplete: true },
]

/** Usuario mock por rol, usado por el selector de rol de la demostración. */
export const demoUserByRole: Record<string, string> = {
  estudiante: 'u-est',
  facilitador: 'u-fac',
  administrador: 'u-adn',
}
