import type { RouteObject } from 'react-router'
import { AppLayout } from './components/layout/AppLayout'
import CheckPage from './pages/CheckPage'
import DashboardPage from './pages/DashboardPage'
import DocsPage from './pages/DocsPage'
import HistoryPage from './pages/HistoryPage'
import HomePage from './pages/HomePage'
import NotFoundPage from './pages/NotFoundPage'
import PredictionPage from './pages/PredictionPage'

/** The complete route map (CLAUDE.md, CURRENT SCOPE). Nothing else. */
export const routes: RouteObject[] = [
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'check', element: <CheckPage /> },
      { path: 'history', element: <HistoryPage /> },
      { path: 'history/:id', element: <PredictionPage /> },
      { path: 'docs', element: <DocsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
