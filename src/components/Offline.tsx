// "You're offline": shown instead of the app whenever there's no connection.

import { useSyncExternalStore } from 'react';
import './Offline.css';

function subscribe(cb: () => void) {
  window.addEventListener('online', cb);
  window.addEventListener('offline', cb);
  return () => {
    window.removeEventListener('online', cb);
    window.removeEventListener('offline', cb);
  };
}

// eslint-disable-next-line react-refresh/only-export-components
export function useOnline(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
}

export function OfflineScreen() {
  return (
    <main className="offline">
      <img
        src={`${import.meta.env.BASE_URL}icons/big-bucks-icon.svg`}
        alt=""
        width={96}
        height={96}
      />
      <h1>You're offline</h1>
      <p>
        Big Bucks Classroom needs an internet connection. Your screen will return when you're back
        online.
      </p>
    </main>
  );
}
