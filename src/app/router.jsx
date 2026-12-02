// This file is configuration, not a component, so the Fast Refresh (hot reload) rule doesn't apply.
/* eslint-disable react-refresh/only-export-components */
import { lazy } from 'react'
import { createBrowserRouter } from 'react-router-dom'

import MainLayout from '../layouts/MainLayout'
import AuthLayout from '../layouts/AuthLayout'
import ProtectedRoute from '../components/ProtectedRoute/ProtectedRoute'
import ErrorBoundary from '../components/ErrorBoundary/ErrorBoundary'

// Small, often-used pages: loaded immediately (part of the main bundle).
import HomePage from '../pages/HomePage'
import TasksPage from '../pages/TasksPage'
import CreateTaskPage from '../pages/CreateTaskPage'
import EditTaskPage from '../pages/EditTaskPage'
import OfflinePage from '../pages/OfflinePage'
import LoginPage from '../pages/LoginPage'
import SignupPage from '../pages/SignupPage'
import NotFoundPage from '../pages/NotFoundPage'

// Heavier pages: React.lazy splits each into its own JS file, downloaded
// only when the user opens that page. <Suspense> in the layouts shows a
// spinner while the file loads.
const AboutPage = lazy(() => import('../pages/AboutPage'))
const DashboardPage = lazy(() => import('../pages/DashboardPage'))
const SprintsPage = lazy(() => import('../pages/SprintsPage'))
const SprintDetailsPage = lazy(() => import('../pages/SprintDetailsPage'))
const TaskDetailsPage = lazy(() => import('../pages/TaskDetailsPage'))
const ProfileLayout = lazy(() => import('../layouts/ProfileLayout'))
const ProfileOverviewPage = lazy(() => import('../pages/ProfileOverviewPage'))
const ProfileBookmarksPage = lazy(() => import('../pages/ProfileBookmarksPage'))
const BookmarksPage = lazy(() => import('../pages/BookmarksPage'))
const ProfileActivityPage = lazy(() => import('../pages/ProfileActivityPage'))
const ProfileSettingsPage = lazy(() => import('../pages/ProfileSettingsPage'))

export const router = createBrowserRouter([
  {
    // Shared layout: header + footer around every page below.
    element: <MainLayout />,
    errorElement: <ErrorBoundary />,
    children: [
      // Public pages
      { path: '/', element: <HomePage /> },
      { path: '/about', element: <AboutPage /> },
      { path: '/tasks', element: <TasksPage /> },
      { path: '/tasks/:taskId', element: <TaskDetailsPage /> }, // dynamic route
      { path: '/offline', element: <OfflinePage /> },
      { path: '/bookmarks', element: <BookmarksPage /> }, // guests' starred tasks (local)
      // Unknown URLs: 404 inside the normal layout, so the navigation is still there.
      { path: '*', element: <NotFoundPage /> },

      // Protected pages: ProtectedRoute renders <Outlet /> only for signed-in users.
      {
        element: <ProtectedRoute />,
        children: [
          // "/tasks/new" is matched before "/tasks/:taskId" because static segments win.
          { path: '/tasks/new', element: <CreateTaskPage /> },
          { path: '/tasks/:taskId/edit', element: <EditTaskPage /> },
          { path: '/dashboard', element: <DashboardPage /> },
          { path: '/sprints', element: <SprintsPage /> },
          { path: '/sprints/:sprintId', element: <SprintDetailsPage /> },
          {
            // Nested routes: ProfileLayout shows tabs + <Outlet /> for the child page.
            path: '/profile',
            element: <ProfileLayout />,
            children: [
              { index: true, element: <ProfileOverviewPage /> },
              { path: 'bookmarks', element: <ProfileBookmarksPage /> },
              { path: 'activity', element: <ProfileActivityPage /> },
              { path: 'settings', element: <ProfileSettingsPage /> },
            ],
          },
        ],
      },
    ],
  },
  {
    // Second shared layout for the auth pages (no header nav).
    element: <AuthLayout />,
    errorElement: <ErrorBoundary />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/signup', element: <SignupPage /> },
    ],
  },
])
