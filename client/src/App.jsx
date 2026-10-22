import { useState, useEffect } from 'react';
import { api } from './services/api';
import { CheckCircle2, XCircle, RefreshCw, Database, Server, Monitor } from 'lucide-react';

export default function App() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const checkHealth = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.get('/health');
      setHealth(data);
    } catch (err) {
      setError(err.message || 'Failed to connect to backend server');
      setHealth(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  return (
    <div className="min-h-screen flex flex-col justify-between p-6 md:p-12">
      {/* Header */}
      <header className="max-w-4xl w-full mx-auto flex items-center justify-between border-b border-surface-border pb-6">
        <div className="flex items-center gap-3">
          <img src="/logo.svg" alt="VYNORA Logo" className="h-9 w-auto" />
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          Phase 1: Foundation Active
        </div>
      </header>

      {/* Main Content Card */}
      <main className="max-w-4xl w-full mx-auto my-12">
        <div className="bg-surface-panel border border-surface-border rounded-xl p-8 shadow-sm">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-extrabold text-ink-primary tracking-tight">
              VYNORA System Health Check
            </h1>
            <p className="mt-2 text-ink-secondary text-base">
              Verifying foundational communication across Frontend (Vite), Backend REST API (Express), and Database (MySQL).
            </p>
          </div>

          {/* Service Status Grid */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Frontend */}
            <div className="p-5 rounded-lg border border-surface-border bg-surface-subtle/50 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5 text-sm font-semibold text-ink-primary">
                  <Monitor className="w-4 h-4 text-brand-600" />
                  Frontend SPA
                </div>
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              </div>
              <div className="mt-4">
                <span className="text-xs text-ink-muted block font-mono">React 18 + Vite</span>
                <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 inline-block mt-1">
                  Active (Port 5173)
                </span>
              </div>
            </div>

            {/* Backend API */}
            <div className="p-5 rounded-lg border border-surface-border bg-surface-subtle/50 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5 text-sm font-semibold text-ink-primary">
                  <Server className="w-4 h-4 text-brand-600" />
                  Backend REST API
                </div>
                {loading ? (
                  <RefreshCw className="w-4 h-4 text-ink-muted animate-spin" />
                ) : health?.status === 'ok' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-600" />
                )}
              </div>
              <div className="mt-4">
                <span className="text-xs text-ink-muted block font-mono">Node.js + Express</span>
                <span className={`text-xs font-medium px-2 py-0.5 rounded border inline-block mt-1 ${
                  health?.status === 'ok'
                    ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                    : 'text-rose-700 bg-rose-50 border-rose-200'
                }`}>
                  {loading ? 'Checking...' : health?.status === 'ok' ? 'Connected (Port 5000)' : 'Unreachable'}
                </span>
              </div>
            </div>

            {/* Database */}
            <div className="p-5 rounded-lg border border-surface-border bg-surface-subtle/50 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5 text-sm font-semibold text-ink-primary">
                  <Database className="w-4 h-4 text-brand-600" />
                  MySQL Database
                </div>
                {loading ? (
                  <RefreshCw className="w-4 h-4 text-ink-muted animate-spin" />
                ) : health?.database === 'connected' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-600" />
                )}
              </div>
              <div className="mt-4">
                <span className="text-xs text-ink-muted block font-mono">MySQL 8.x (vynora_db)</span>
                <span className={`text-xs font-medium px-2 py-0.5 rounded border inline-block mt-1 ${
                  health?.database === 'connected'
                    ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                    : 'text-rose-700 bg-rose-50 border-rose-200'
                }`}>
                  {loading ? 'Checking...' : health?.database === 'connected' ? 'Pool Alive (Port 3306)' : 'Disconnected'}
                </span>
              </div>
            </div>
          </div>

          {/* Diagnostic Info */}
          {error && (
            <div className="mt-6 p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm">
              <p className="font-semibold">Backend Connection Notice:</p>
              <p className="mt-1 font-mono text-xs">{error}</p>
              <p className="mt-2 text-xs text-rose-600">Ensure the backend server is running with <code className="bg-rose-100 px-1 py-0.5 rounded">npm run dev:server</code>.</p>
            </div>
          )}

          {health && (
            <div className="mt-6 p-4 rounded-lg bg-surface-subtle border border-surface-border text-xs text-ink-secondary">
              <span className="font-semibold text-ink-primary block mb-1">Server Response payload:</span>
              <pre className="font-mono text-ink-muted overflow-x-auto">{JSON.stringify(health, null, 2)}</pre>
            </div>
          )}

          {/* Action Row */}
          <div className="mt-6 pt-6 border-t border-surface-border flex items-center justify-between">
            <span className="text-xs text-ink-muted">
              Ready to proceed to Phase 2 (Authentication & Schema) upon approval.
            </span>
            <button
              onClick={checkHealth}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-lg transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Re-test Health
            </button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-4xl w-full mx-auto text-center border-t border-surface-border pt-6 text-xs text-ink-muted">
        VYNORA &copy; 2026 — BSCS Final Year Project
      </footer>
    </div>
  );
}
