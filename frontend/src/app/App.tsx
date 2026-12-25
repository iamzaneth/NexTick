import MainLayout from './layout/MainLayout';
import TradingWorkspace from '../features/trading/TradingWorkspace';
import PrivacyPage from '../features/legal/PrivacyPage';
import TermsPage from '../features/legal/TermsPage';

function App() {
  const pathname = window.location.pathname;
  const page =
    pathname === '/terms' ? (
      <TermsPage />
    ) : pathname === '/privacy' ? (
      <PrivacyPage />
    ) : (
      <TradingWorkspace />
    );

  return <MainLayout>{page}</MainLayout>;
}

export default App;
