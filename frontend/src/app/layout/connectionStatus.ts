import type { SocketConnectionStatus } from '../../shared/services/socketStatus';
import type { ApiStatus } from './useApiHealthStatus';

export function getConnectionStatus(socket: SocketConnectionStatus, api: ApiStatus) {
  if (socket === 'reconnecting') {
    return 'reconnecting';
  }
  if (socket === 'offline' && api === 'offline') {
    return 'offline';
  }
  if (socket === 'offline' || api === 'offline') {
    return 'degraded';
  }
  return socket === 'live' && api === 'online' ? 'connected' : 'connecting';
}
