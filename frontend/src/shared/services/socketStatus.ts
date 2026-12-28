export type SocketConnectionStatus = 'connecting' | 'live' | 'reconnecting' | 'offline';
type Listener = (status: SocketConnectionStatus) => void;

// The footer can observe the active workspace without opening a socket on legal pages.
let current: SocketConnectionStatus | null = null;
const listeners = new Set<Listener>();

export const getSocketStatus = () => current;

export function publishSocketStatus(status: SocketConnectionStatus) {
  current = status;
  listeners.forEach((listener) => listener(status));
}

export function subscribeToSocketStatus(listener: Listener) {
  listeners.add(listener);
  if (current !== null) {
    listener(current);
  }
  return () => {
    listeners.delete(listener);
  };
}

// The first successful connection already gets a snapshot and an initial REST request.
export function subscribeToSocketRecovery(onRecovery: () => void) {
  let interrupted = false;
  return subscribeToSocketStatus((status) => {
    if (status === 'offline' || status === 'reconnecting') {
      interrupted = true;
    } else if (status === 'live' && interrupted) {
      interrupted = false;
      onRecovery();
    }
  });
}
