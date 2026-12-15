import React, { Component, StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error instanceof Error ? error.message : 'Terjadi kesalahan saat memuat antarmuka.',
    };
  }

  private handleResetAndReload = async () => {
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
    } catch {
      // Ignore cleanup failures
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
          <div className="max-w-md w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-sm">
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">
              Tampilan KOMPOS Perlu Dimuat Ulang
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Aplikasi mendeteksi pembaruan modul atau cache lama yang perlu disegarkan agar semua fitur berjalan normal.
            </p>
            {this.state.errorMessage && (
              <p className="text-xs font-mono text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 rounded-lg p-2.5 break-words">
                {this.state.errorMessage}
              </p>
            )}
            <button
              type="button"
              onClick={this.handleResetAndReload}
              className="w-full py-2.5 px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold cursor-pointer"
            >
              Segarkan &amp; Bersihkan Cache
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

if ('caches' in window) {
  caches
    .keys()
    .then((keys) =>
      Promise.all(
        keys
          .filter((k) => k === 'kompos-superapp-v1' || k === 'kompos-superapp-v2' || k === 'kompos-superapp-v3')
          .map((k) => caches.delete(k))
      )
    )
    .catch(() => undefined);
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      try {
        if (hadController && !reloaded && !sessionStorage.getItem('kompos_sw_refreshed')) {
          reloaded = true;
          sessionStorage.setItem('kompos_sw_refreshed', '1');
          window.location.reload();
        }
      } catch {
        // Ignore sessionStorage error
      }
    });

    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => reg.update().catch(() => undefined))
      .catch(() => undefined);
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>
);
