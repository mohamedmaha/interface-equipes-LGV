import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { ImportPage } from '@/features/pdf-import/ImportPage';
import { LivePage } from '@/features/live-feed/LivePage';
import { ZonesPage } from '@/features/zones/ZonesPage';
import { BilanPage } from '@/features/stats/BilanPage';
import { DashboardPage } from '@/features/stats/DashboardPage';
import { ProgrammePage } from '@/features/tasks/ProgrammePage';
import { TelegramPage } from '@/features/telegram/TelegramPage';
import { TerrainLayout } from '@/features/terrain/TerrainLayout';
import { ZoneProgrammePage } from '@/features/terrain/ZoneProgrammePage';
import { AjouterPage } from '@/features/terrain/AjouterPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/chef/live" replace /> },

      // Mode CHEF
      { path: 'chef/import', element: <ImportPage /> },
      { path: 'chef/live', element: <LivePage /> },
      { path: 'chef/zones', element: <ZonesPage /> },
      { path: 'chef/dashboard', element: <DashboardPage /> },
      { path: 'chef/bilan', element: <BilanPage /> },
      { path: 'chef/programme', element: <ProgrammePage /> },
      { path: 'chef/telegram', element: <TelegramPage /> },

      // Mode TERRAIN
      { path: 'terrain', element: <Navigate to="/terrain/Z1/programme" replace /> },
      {
        path: 'terrain/:zoneId',
        element: <TerrainLayout />,
        children: [
          { index: true, element: <Navigate to="programme" replace /> },
          { path: 'programme', element: <ZoneProgrammePage /> },
          { path: 'ajouter', element: <AjouterPage /> },
        ],
      },

      { path: '*', element: <Navigate to="/chef/live" replace /> },
    ],
  },
]);
