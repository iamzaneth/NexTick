import { lazy, Suspense } from 'react';
import MainLayout from './layout/MainLayout';
import TradingWorkspace from '../features/trading/TradingWorkspace';
import PrivacyPage from '../features/legal/PrivacyPage';
import TermsPage from '../features/legal/TermsPage';

const PipelinePage = lazy(() => import('../features/pipeline/PipelinePage'));

function App() {
  const pathname = window.location.pathname;
  const page =
    pathname === '/terms' ? (
      <TermsPage />
    ) : pathname === '/privacy' ? (
      <PrivacyPage />
    ) : pathname === '/pipeline' || pathname === '/pipeline/' ? (
      <Suspense fallback={<p className="p-6 text-gray-300">Loading pipeline…</p>}>
        <PipelinePage />
      </Suspense>
    ) : (
      <TradingWorkspace />
    );

  return <MainLayout>{page}</MainLayout>;
}

export default App;
