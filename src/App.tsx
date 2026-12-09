import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ResqnetProvider } from './context/ResqnetContext';
import { RadiantAtmosphere } from './components/background/RadiantAtmosphere';
import { AppShell } from './components/layout/AppShell';
import { LandingPage } from './pages/LandingPage';
import { CommandCenterPage } from './pages/CommandCenterPage';

const LiveMapPage = lazy(() =>
  import('./pages/LiveMapPage').then((m) => ({ default: m.LiveMapPage }))
);
const AgentControlRoomPage = lazy(() =>
  import('./pages/AgentControlRoomPage').then((m) => ({ default: m.AgentControlRoomPage }))
);
const SimulationPage = lazy(() =>
  import('./pages/SimulationPage').then((m) => ({ default: m.SimulationPage }))
);
const ResourcesPage = lazy(() =>
  import('./pages/ResourcesPage').then((m) => ({ default: m.ResourcesPage }))
);
const LogisticsPage = lazy(() =>
  import('./pages/LogisticsPage').then((m) => ({ default: m.LogisticsPage }))
);
const IncidentsPage = lazy(() =>
  import('./pages/IncidentsPage').then((m) => ({ default: m.IncidentsPage }))
);
const AnalyticsPage = lazy(() =>
  import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);

const PageLoader = () => (
  <div className="p-8 rounded-2xl aether-glass text-center text-sm font-mono-tech text-[#525866]">
    Loading AETHER module...
  </div>
);

export function App() {
  return (
    <ResqnetProvider>
      <RadiantAtmosphere />
      <div className="relative z-10 min-h-screen">
        <BrowserRouter>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route
                path="/command"
                element={
                  <AppShell>
                    <CommandCenterPage />
                  </AppShell>
                }
              />
              <Route
                path="/map"
                element={
                  <AppShell>
                    <LiveMapPage />
                  </AppShell>
                }
              />
              <Route
                path="/agents"
                element={
                  <AppShell>
                    <AgentControlRoomPage />
                  </AppShell>
                }
              />
              <Route
                path="/simulation"
                element={
                  <AppShell>
                    <SimulationPage />
                  </AppShell>
                }
              />
              <Route
                path="/resources"
                element={
                  <AppShell>
                    <ResourcesPage />
                  </AppShell>
                }
              />
              <Route
                path="/logistics"
                element={
                  <AppShell>
                    <LogisticsPage />
                  </AppShell>
                }
              />
              <Route
                path="/incidents"
                element={
                  <AppShell>
                    <IncidentsPage />
                  </AppShell>
                }
              />
              <Route
                path="/analytics"
                element={
                  <AppShell>
                    <AnalyticsPage />
                  </AppShell>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </div>
    </ResqnetProvider>
  );
}

export default App;
