import type { RegistrationRequest, User } from '@/types'

/** Usuarios de muestra. */
export const mockUsers: User[] = [
  { id: 'u-est', name: 'Valentina Ríos Mendoza', email: 'estudiante.demo@unicesar.edu.co', role: 'estudiante', program: 'Ingeniería de Sistemas', faculty: 'Facultad de Ingenierías y Tecnológicas', semester: '6', active: true, phone: '+57 300 000 0001', areas: [], profileComplete: true, userType: 'Estudiante' },
  // Primer ingreso: muestra la pantalla "Completa tu perfil".
  { id: 'u-new', name: 'Camilo Andrés Torres', email: 'estudiante.nuevo@unicesar.edu.co', role: 'estudiante', program: '', active: true, areas: [], profileComplete: false, userType: 'Estudiante' },
  { id: 'u-e2', name: 'Laura Sofía Peña', email: 'usuario.uno@unicesar.edu.co', role: 'estudiante', program: 'Enfermería', active: true, areas: [], profileComplete: true, userType: 'Estudiante' },
  { id: 'u-e3', name: 'Daniel Felipe Orozco', email: 'usuario.dos@unicesar.edu.co', role: 'estudiante', program: 'Ingeniería de Sistemas', active: true, areas: [], profileComplete: true, userType: 'Estudiante' },
  { id: 'u-e4', name: 'María Camila Pacheco', email: 'usuario.tres@unicesar.edu.co', role: 'estudiante', program: 'Derecho', active: true, areas: [], profileComplete: true, userType: 'Estudiante' },
  { id: 'u-e5', name: 'Santiago Rangel Arzuaga', email: 'usuario.cuatro@unicesar.edu.co', role: 'estudiante', program: 'Contaduría Pública', active: false, areas: [], profileComplete: true, userType: 'Estudiante' },
  // Los facilitadores solo ven las áreas que el administrador les asigna.
  { id: 'u-fac', name: 'Andrés Quintero', email: 'facilitador.demo@unicesar.edu.co', role: 'facilitador', program: '', active: true, areas: ['asesorias', 'actividades', 'tablets'], profileComplete: true, userType: 'Administrativo' },
  { id: 'u-f2', name: 'Marcela Rojas Villero', email: 'facilitador.dos@unicesar.edu.co', role: 'facilitador', program: '', active: true, areas: ['espacios', 'capacitaciones', 'asesorias'], profileComplete: true, userType: 'Administrativo' },
  { id: 'u-f3', name: 'Julián Mejía Cuello', email: 'julian.mejia@unicesar.edu.co', role: 'facilitador', program: '', active: true, areas: ['asesorias', 'capacitaciones'], profileComplete: true, userType: 'Administrativo' },
  { id: 'u-f4', name: 'Natalia Barros Daza', email: 'natalia.barros@unicesar.edu.co', role: 'facilitador', program: '', active: true, areas: ['asesorias', 'tablets'], profileComplete: true, userType: 'Administrativo' },
  { id: 'u-e6', name: 'Sebastián Maestre Lacouture', email: 'sebastian.maestre@unicesar.edu.co', role: 'estudiante', program: 'Medicina', active: true, areas: [], profileComplete: true, userType: 'Estudiante' },
  { id: 'u-e7', name: 'Isabella Cuello Zuleta', email: 'isabella.cuello@unicesar.edu.co', role: 'estudiante', program: 'Psicología', active: true, areas: [], profileComplete: true, userType: 'Estudiante' },
  { id: 'u-e8', name: 'Mateo Fuentes Ariza', email: 'mateo.fuentes@unicesar.edu.co', role: 'estudiante', program: 'Administración de Empresas', active: true, areas: [], profileComplete: true, userType: 'Estudiante' },
  { id: 'u-e9', name: 'Karen Dayana Molina', email: 'karen.molina@unicesar.edu.co', role: 'estudiante', program: 'Licenciatura en Matemáticas', active: true, areas: [], profileComplete: true, userType: 'Estudiante' },
  { id: 'u-adn', name: 'Carolina Martínez', email: 'admin.demo@unicesar.edu.co', role: 'administrador', program: '', active: true, areas: [], profileComplete: true, userType: 'Administrativo' },
]

/** Solicitudes de cuenta de ejemplo (docentes y administrativos esperan la aprobación del administrador). */
export const mockRegistrationRequests: RegistrationRequest[] = [
  { id: 'rr-1', name: 'Hernando Daza Ovalle', email: 'hernando.daza@unicesar.edu.co', userType: 'Docente', phone: '301 555 0101', createdAt: '2026-11-03T14:20:00', status: 'Pendiente' },
  { id: 'rr-2', name: 'Liliana Ospino Romero', email: 'liliana.ospino@unicesar.edu.co', userType: 'Administrativo', phone: '315 555 0202', createdAt: '2026-11-04T09:05:00', status: 'Pendiente' },
]

/** Usuario mock por rol, usado por el selector de rol de la demostración. */
export const demoUserByRole: Record<string, string> = {
  estudiante: 'u-est',
  facilitador: 'u-fac',
  administrador: 'u-adn',
}
