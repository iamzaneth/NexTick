import { useEffect, useState, type ReactNode } from 'react';
import MainLayout from './layout/MainLayout';

function loadPage() {
  switch (window.location.pathname.replace(/\/$/, '')) {
    case '/terms':
      return import('../features/legal/TermsPage');
    case '/privacy':
      return import('../features/legal/PrivacyPage');
    case '/pipeline':
      return import('../features/pipeline/PipelinePage');
    default:
      return import('../features/trading/TradingWorkspace');
  }
}

export default function App() {
  const [page, setPage] = useState<ReactNode>(
    <p className="p-6 text-(--muted)" role="status">
      Loading workspace…
    </p>,
  );

  // Mount as soon as the module is ready. Waiting on a Suspense fallback also
  // delays the chart's first history request and room subscription.
  useEffect(() => {
    let active = true;
    void loadPage().then(
      ({ default: Page }) => {
        if (active) {
          setPage(<Page />);
        }
      },
      () => {
        if (active) {
          setPage(<p role="alert">Couldn’t load this page. Please reload to try again.</p>);
        }
      },
    );
    return () => {
      active = false;
    };
  }, []);

  return <MainLayout>{page}</MainLayout>;
}
