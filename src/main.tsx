import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import { registerSW } from 'virtual:pwa-register';
import { AlertTriangle, RefreshCw, WifiOff } from 'lucide-react';
import './index.css';

// Activate new deployments immediately so users do not continue using stale
// cached attendance controls after an update.
let reloadPwaApp: (reloadPage?: boolean) => void;
reloadPwaApp = registerSW({
  immediate: true,
  onNeedRefresh() {
    reloadPwaApp(true);
  },
});

// Global error traps to avoid unhandled async promise rejections crashing the runtime in iframe
if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    console.warn('Trapped unhandled promise rejection in BIMS runtime:', event.reason);
    event.preventDefault();
  });

  window.addEventListener('error', (event) => {
    console.warn('Trapped window error in BIMS runtime:', event.error || event.message);
    if (!event.error && !event.message) {
      event.preventDefault();
    }
  });
}

function AppRoot() {
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [isRetrying, setIsRetrying] = useState(false);

  const checkConnection = async () => {
    try {
      const response = await fetch('/api/health', {
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      });
      return response.ok;
    } catch {
      return false;
    }
  };

  useEffect(() => {
    let isMounted = true;
    const checkAndUpdateConnection = () => {
      if (!navigator.onLine) {
        setIsOnline(false);
        return;
      }

      void checkConnection().then((connected) => {
        if (isMounted) setIsOnline(connected);
      });
    };

    checkAndUpdateConnection();
    window.addEventListener('online', checkAndUpdateConnection);
    window.addEventListener('offline', checkAndUpdateConnection);

    return () => {
      isMounted = false;
      window.removeEventListener('online', checkAndUpdateConnection);
      window.removeEventListener('offline', checkAndUpdateConnection);
    };
  }, []);

  const retryConnection = async () => {
    setIsRetrying(true);
    const connected = await checkConnection();
    setIsOnline(connected);
    setIsRetrying(false);
  };

  return (
    <ErrorBoundary>
      {!isOnline && (
        <section
          className="mx-auto my-4 w-[calc(100%-2rem)] max-w-3xl rounded-2xl border border-amber-200 bg-white p-5 text-slate-900 shadow-lg dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 sm:p-6"
          role="alert"
          aria-live="polite"
        >
          <div className="flex items-center gap-3">
            <WifiOff className="h-8 w-8 shrink-0 text-orange-600 dark:text-orange-400" aria-hidden="true" />
            <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
              <h1 className="text-lg font-bold sm:text-xl">Connection Unstable</h1>
              <span className="rounded-full bg-orange-100 px-3 py-1 text-sm font-semibold text-orange-700 dark:bg-orange-950 dark:text-orange-300">
                Warning
              </span>
            </div>
          </div>
          <p className="mt-4 text-sm leading-6 text-slate-700 dark:text-slate-300 sm:text-base">
            Your internet connection is weak or unavailable. Some content may take longer to load or may not sync.
          </p>
          <p className="mt-3 text-sm leading-6 text-slate-700 dark:text-slate-300 sm:text-base">
            Please check your internet connection and try again.
          </p>
          <button
            type="button"
            className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-slate-900 px-5 py-3 font-semibold text-white transition-colors hover:bg-slate-700 disabled:cursor-wait disabled:opacity-70 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
            onClick={retryConnection}
            disabled={isRetrying}
          >
            <RefreshCw className={`h-5 w-5 ${isRetrying ? 'animate-spin' : ''}`} aria-hidden="true" />
            {isRetrying ? 'Checking Connection...' : 'Retry Connection'}
          </button>
          <p className="mt-4 flex items-center justify-center gap-2 text-sm text-slate-500 dark:text-slate-400" role="status">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            {isRetrying ? 'Checking your connection...' : 'Waiting for a stable connection...'}
          </p>
        </section>
      )}
      <App />
    </ErrorBoundary>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppRoot />
  </StrictMode>,
);
