import React, { Suspense, lazy } from 'react';
import { FitMatchProvider, useFitMatch } from './context/FitMatchContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { LandingPage } from './pages/LandingPage';

const AuthPage = lazy(() =>
  import('./pages/AuthPage').then((m) => ({ default: m.AuthPage }))
);
const MeasurementProfilePage = lazy(() =>
  import('./pages/MeasurementProfilePage').then((m) => ({ default: m.MeasurementProfilePage }))
);
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const BrandComparisonPage = lazy(() =>
  import('./pages/BrandComparisonPage').then((m) => ({ default: m.BrandComparisonPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const ExtensionPage = lazy(() =>
  import('./pages/ExtensionPage').then((m) => ({ default: m.ExtensionPage }))
);
const LegalPages = lazy(() =>
  import('./pages/LegalPages').then((m) => ({ default: m.LegalPages }))
);

const PageLoader: React.FC = () => (
  <div className="mx-auto max-w-6xl px-4 py-16 text-center text-sm text-[#6E6A63]">
    Loading...
  </div>
);

const AppShell: React.FC = () => {
  const { route } = useFitMatch();

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F5] text-[#1C1B19]">
      <Navbar />
      <main className="flex-1">
        <Suspense fallback={<PageLoader />}>
          {route === 'landing' && <LandingPage />}
          {route === 'auth' && <AuthPage />}
          {route === 'measurements' && <MeasurementProfilePage />}
          {route === 'dashboard' && <DashboardPage />}
          {route === 'compare' && <BrandComparisonPage />}
          {route === 'admin' && <AdminDashboardPage />}
          {route === 'extension' && <ExtensionPage />}
          {(route === 'privacy' || route === 'terms' || route === 'contact') && (
            <LegalPages page={route} />
          )}
        </Suspense>
      </main>
      <Footer />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <FitMatchProvider>
      <AppShell />
    </FitMatchProvider>
  );
};

export default App;
