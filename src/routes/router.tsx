import { createBrowserRouter, Navigate } from 'react-router-dom'
import { PublicLayout } from '@/components/layout/PublicLayout'
import { ManagementLayout } from '@/components/layout/ManagementLayout'
import { ProtectedRoute } from './ProtectedRoute'
import { adminRoles, canManageSpaceCatalog, institutionalRoles, staffRoles } from '@/config/roles'

import HomePage from '@/pages/public/HomePage'
import ServicesPage from '@/pages/public/ServicesPage'
import ResourcesPage from '@/pages/public/ResourcesPage'
import TrainingInfoPage from '@/pages/public/TrainingInfoPage'
import SelfArchivePage from '@/pages/public/SelfArchivePage'
import AdvisoryPage from '@/pages/public/AdvisoryPage'
import SpacesPage from '@/pages/public/SpacesPage'
import TabletsPage from '@/pages/public/TabletsPage'
import LoginPage from '@/pages/public/LoginPage'
import RegisterPage from '@/pages/public/RegisterPage'
import NotFoundPage from '@/pages/public/NotFoundPage'
import ActivitiesPage from '@/pages/public/ActivitiesPage'
import ActivitiesAdminPage from '@/pages/library/ActivitiesAdminPage'

import AccountLayout from '@/pages/user/AccountLayout'
import AccountPage from '@/pages/user/AccountPage'
import MyRequestsPage from '@/pages/user/MyRequestsPage'
import MyReservationsPage from '@/pages/user/MyReservationsPage'
import NotificationsPage from '@/pages/user/NotificationsPage'
import TrainingRequestPage from '@/pages/user/TrainingRequestPage'
import ReservePage from '@/pages/user/ReservePage'
import AttendancePage from '@/pages/user/AttendancePage'

import FacilitatorDashboardPage from '@/pages/facilitator/FacilitatorDashboardPage'
import FacilitatorAgendaPage from '@/pages/facilitator/FacilitatorAgendaPage'

import LibraryDashboardPage from '@/pages/library/LibraryDashboardPage'
import TrainingRequestsAdminPage from '@/pages/library/TrainingRequestsAdminPage'
import ReservationsAdminPage from '@/pages/library/ReservationsAdminPage'
import BlocksPage from '@/pages/library/BlocksPage'
import TabletsAdminPage from '@/pages/library/TabletsAdminPage'
import LoansAdminPage from '@/pages/library/LoansAdminPage'
import TabletIncidentsPage from '@/pages/library/TabletIncidentsPage'
import TabletRequestPage from '@/pages/user/TabletRequestPage'

import ResourcesAdminPage from '@/pages/admin/ResourcesAdminPage'
import UsersAdminPage from '@/pages/admin/UsersAdminPage'
import TrainingLinesAdminPage from '@/pages/admin/TrainingLinesAdminPage'
import AdvisoryAdminPage from '@/pages/admin/AdvisoryAdminPage'
import SpacesAdminPage from '@/pages/admin/SpacesAdminPage'
import StatisticsPage from '@/pages/admin/StatisticsPage'
import SettingsPage from '@/pages/admin/SettingsPage'

/** Mapa de rutas. Cada grupo de ProtectedRoute declara los roles permitidos. */
export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/registro', element: <RegisterPage /> },
  {
    element: <PublicLayout />,
    children: [
      // Módulo público
      { index: true, element: <HomePage /> },
      { path: 'servicios', element: <ServicesPage /> },
      { path: 'recursos', element: <ResourcesPage /> },
      { path: 'actividades', element: <ActivitiesPage /> },
      { path: 'capacitaciones', element: <TrainingInfoPage /> },
      { path: 'autoarchivo', element: <SelfArchivePage /> },
      { path: 'asesorias', element: <AdvisoryPage /> },
      { path: 'espacios', element: <SpacesPage /> },
      { path: 'tablets', element: <TabletsPage /> },

      // Módulo usuario
      {
        element: <ProtectedRoute roles={institutionalRoles} />,
        children: [
          {
            path: 'mi-espacio',
            children: [
              {
                element: <AccountLayout />,
                children: [
                  { index: true, element: <AccountPage /> },
                  { path: 'solicitudes', element: <MyRequestsPage /> },
                  { path: 'reservas', element: <MyReservationsPage /> },
                  { path: 'notificaciones', element: <NotificationsPage /> },
                ],
              },
              { path: 'capacitacion/nueva', element: <TrainingRequestPage /> },
              { path: 'reservar', element: <ReservePage /> },
              { path: 'tablet', element: <TabletRequestPage /> },
            ],
          },
          // El QR de asistencia lleva aquí (?token=…): con la sesión iniciada, la asistencia se registra sola.
          { path: 'asistencia', element: <AttendancePage /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },

  // Módulos de gestión (facilitador, biblioteca, administrador)
  {
    element: <ProtectedRoute roles={staffRoles} />,
    children: [
      {
        element: <ManagementLayout />,
        children: [
          { path: 'biblioteca', element: <LibraryDashboardPage /> },
          {
            element: <ProtectedRoute area="asesorias" />,
            children: [
              { path: 'facilitador', element: <FacilitatorDashboardPage /> },
              { path: 'facilitador/agenda', element: <FacilitatorAgendaPage /> },
            ],
          },
          { element: <ProtectedRoute area="capacitaciones" />, children: [{ path: 'biblioteca/capacitaciones', element: <TrainingRequestsAdminPage /> }] },
          { element: <ProtectedRoute area="actividades" />, children: [{ path: 'biblioteca/actividades', element: <ActivitiesAdminPage /> }] },
          {
            element: <ProtectedRoute area="espacios" />,
            children: [
              { path: 'biblioteca/reservas', element: <ReservationsAdminPage /> },
              { path: 'biblioteca/bloqueos', element: <BlocksPage /> },
            ],
          },
          { element: <ProtectedRoute allow={canManageSpaceCatalog} />, children: [{ path: 'admin/espacios', element: <SpacesAdminPage /> }] },
          {
            element: <ProtectedRoute roles={adminRoles} />,
            children: [
              { path: 'biblioteca/tablets', element: <TabletsAdminPage /> },
              { path: 'biblioteca/prestamos', element: <LoansAdminPage /> },
              { path: 'biblioteca/novedades', element: <TabletIncidentsPage /> },
            ],
          },
          {
            element: <ProtectedRoute roles={adminRoles} />,
            children: [
              { path: 'admin/contenidos', element: <Navigate to="/admin/recursos" replace /> },
              { path: 'admin/recursos', element: <ResourcesAdminPage /> },
              { path: 'admin/usuarios', element: <UsersAdminPage /> },
              { path: 'admin/lineas-formacion', element: <TrainingLinesAdminPage /> },
              { path: 'admin/asesorias', element: <AdvisoryAdminPage /> },
              { path: 'admin/estadisticas', element: <StatisticsPage /> },
              { path: 'admin/parametros', element: <SettingsPage /> },
            ],
          },
        ],
      },
    ],
  },
])
