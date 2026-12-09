import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';
import { ResqnetProvider } from './context/ResqnetContext';
import { RadiantAtmosphere } from './components/background/RadiantAtmosphere';
import { AppShell } from './components/layout/AppShell';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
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

const RequireOperatorAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <PageLoader />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return <>{children}</>;
};

export function App() {
  return (
    <AuthProvider>
      <ResqnetProvider>
        <RadiantAtmosphere />
        <div className="relative z-10 min-h-screen">
          <BrowserRouter>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route
                  path="/command"
                  element={
                    <RequireOperatorAuth>
                      <AppShell>
                        <CommandCenterPage />
                      </AppShell>
                    </RequireOperatorAuth>
                  }
                />
                <Route
                  path="/map"
                  element={
                    <RequireOperatorAuth>
                      <AppShell>
                        <LiveMapPage />
                      </AppShell>
                    </RequireOperatorAuth>
                  }
                />
                <Route
                  path="/agents"
                  element={
                    <RequireOperatorAuth>
                      <AppShell>
                        <AgentControlRoomPage />
                      </AppShell>
                    </RequireOperatorAuth>
                  }
                />
                <Route
                  path="/simulation"
                  element={
                    <RequireOperatorAuth>
                      <AppShell>
                        <SimulationPage />
                      </AppShell>
                    </RequireOperatorAuth>
                  }
                />
                <Route
                  path="/resources"
                  element={
                    <RequireOperatorAuth>
                      <AppShell>
                        <ResourcesPage />
                      </AppShell>
                    </RequireOperatorAuth>
                  }
                />
                <Route
                  path="/logistics"
                  element={
                    <RequireOperatorAuth>
                      <AppShell>
                        <LogisticsPage />
                      </AppShell>
                    </RequireOperatorAuth>
                  }
                />
                <Route
                  path="/incidents"
                  element={
                    <RequireOperatorAuth>
                      <AppShell>
                        <IncidentsPage />
                      </AppShell>
                    </RequireOperatorAuth>
                  }
                />
                <Route
                  path="/analytics"
                  element={
                    <RequireOperatorAuth>
                      <AppShell>
                        <AnalyticsPage />
                      </AppShell>
                    </RequireOperatorAuth>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </div>
      </ResqnetProvider>
    </AuthProvider>
  );
}

export default App;
