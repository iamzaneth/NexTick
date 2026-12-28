import { useEffect, useId, useState, useSyncExternalStore } from 'react';
import { STATUS_LABELS } from '../../shared/market/display';
import { getSocketStatus, subscribeToSocketStatus } from '../../shared/services/socketStatus';
import { getConnectionStatus } from './connectionStatus';
import { useApiHealthStatus } from './useApiHealthStatus';

const apiLabels = { checking: 'Checking…', online: 'Online', offline: 'Offline' };
const connectionLabels = {
  connecting: 'Connecting',
  connected: 'Connected',
  reconnecting: 'Reconnecting',
  degraded: 'Degraded',
  offline: 'Offline',
};

function ConnectionStatus() {
  const api = useApiHealthStatus();
  const socket = useSyncExternalStore(subscribeToSocketStatus, getSocketStatus);
  const detailsId = useId();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  if (socket === null) {
    return (
      <span className="footer-connection connection" data-status={api}>
        API {apiLabels[api]}
      </span>
    );
  }

  const status = getConnectionStatus(socket, api);
  return (
    <div className="footer-connection" onPointerLeave={() => setOpen(false)}>
      <span
        className="connection"
        data-status={status}
        role="status"
        aria-describedby={detailsId}
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') {
            setOpen(true);
          }
        }}
      >
        <span className="sr-only">Connection status </span>
        {connectionLabels[status]}
      </span>
      <div className="connection-details" id={detailsId} role="tooltip" hidden={!open}>
        <strong>Connection status</strong>
        <dl>
          <div>
            <dt>WebSocket</dt>
            <dd className="connection" data-status={socket}>
              {socket === 'live' ? 'Connected' : STATUS_LABELS[socket]}
            </dd>
          </div>
          <div>
            <dt>REST API</dt>
            <dd className="connection" data-status={api}>
              {apiLabels[api]}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

export default function Footer() {
  return (
    <footer className="app-footer">
      <p>
        © 2026 NexTick<span className="hidden sm:inline">. Crafted by Zaneth.</span>
      </p>
      <a href="/terms">Terms</a>
      <a href="/privacy">Privacy</a>
      <ConnectionStatus />
    </footer>
  );
}
