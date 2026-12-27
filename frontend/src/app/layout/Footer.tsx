import { useApiHealthStatus } from './useApiHealthStatus';

export default function Footer() {
  const status = useApiHealthStatus();

  return (
    <footer className="app-footer">
      <p>
        © 2026 NexTick<span className="hidden sm:inline">. Crafted by Zaneth.</span>
      </p>
      <a href="/terms">Terms</a>
      <a href="/privacy">Privacy</a>
      <span className="connection" data-status={status}>
        API {status === 'checking' ? 'Checking…' : status === 'online' ? 'Online' : 'Offline'}
      </span>
    </footer>
  );
}
