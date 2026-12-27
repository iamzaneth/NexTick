import { lazy, Suspense } from 'react';
import MainLayout from './layout/MainLayout';
import PrivacyPage from '../features/legal/PrivacyPage';
import TermsPage from '../features/legal/TermsPage';

const TradingWorkspace = lazy(() => import('../features/trading/TradingWorkspace'));
const PipelinePage = lazy(() => import('../features/pipeline/PipelinePage'));

function App() {
  const pathname = window.location.pathname;
  const page =
    pathname === '/terms' ? (
      <TermsPage />
    ) : pathname === '/privacy' ? (
      <PrivacyPage />
    ) : pathname === '/pipeline' || pathname === '/pipeline/' ? (
      <PipelinePage />
    ) : (
      <TradingWorkspace />
    );

  return (
    <MainLayout>
      <Suspense
        fallback={
          <p className="p-6 text-(--muted)" role="status">
            Loading workspace…
          </p>
        }
      >
        {page}
      </Suspense>
    </MainLayout>
  );
}

export default App;
