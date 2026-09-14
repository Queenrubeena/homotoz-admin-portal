import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Trash2, ChevronDown, ChevronUp } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  showDetails: boolean;
  isClearing: boolean;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
      isClearing: false
    };
  }

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[React ErrorBoundary Caught Crash]:', error);
    console.error('[Component Stack]:', errorInfo.componentStack);
    this.setState({ errorInfo });
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleClearStorageAndReload = async () => {
    this.setState({ isClearing: true });
    try {
      // Clear localStorage and sessionStorage
      try {
        localStorage.clear();
        sessionStorage.clear();
      } catch (e) {
        console.warn('Could not clear web storage:', e);
      }

      // Clear all IndexedDB databases (such as firestore/[DEFAULT]/...)
      if (typeof window !== 'undefined' && 'indexedDB' in window && indexedDB.databases) {
        try {
          const dbs = await indexedDB.databases();
          for (const dbInfo of dbs) {
            if (dbInfo.name) {
              console.log('[ErrorBoundary] Deleting IndexedDB database:', dbInfo.name);
              indexedDB.deleteDatabase(dbInfo.name);
            }
          }
        } catch (idbErr) {
          console.warn('Could not clear IndexedDB databases:', idbErr);
        }
      }
    } finally {
      setTimeout(() => {
        window.location.reload();
      }, 300);
    }
  };

  public render() {
    if (this.state.hasError) {
      const errorMsg = this.state.error?.message || 'An unexpected application error occurred.';
      const errorStack = this.state.error?.stack || '';
      const componentStack = this.state.errorInfo?.componentStack || '';

      return (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 font-sans selection:bg-blue-600 selection:text-white">
          <div className="w-full max-w-2xl bg-slate-900/90 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl backdrop-blur-sm">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 shrink-0">
                <AlertTriangle className="w-7 h-7" />
              </div>
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-red-400 bg-red-500/10 border border-red-500/20 px-2.5 py-0.5 rounded-full">
                  Runtime Exception Recovered
                </span>
                <h1 className="text-xl sm:text-2xl font-bold text-white mt-1">
                  Homotoz Admin Portal
                </h1>
              </div>
            </div>

            <p className="text-slate-300 text-sm mb-4 leading-relaxed">
              The application encountered an unexpected runtime exception. An isolated error boundary caught this error to prevent a blank screen.
            </p>

            <div className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-4 mb-6 font-mono text-xs text-red-300 break-words">
              <span className="text-slate-500 select-none block mb-1">Error Message:</span>
              {errorMsg}
            </div>

            <div className="flex flex-wrap items-center gap-3 mb-6">
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors shadow-lg shadow-blue-600/20 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                Reload Portal
              </button>

              <button
                type="button"
                onClick={this.handleClearStorageAndReload}
                disabled={this.state.isClearing}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium transition-colors border border-slate-700 cursor-pointer"
              >
                <Trash2 className="w-4 h-4 text-amber-400" />
                {this.state.isClearing ? 'Clearing Storage...' : 'Clear Corrupted Cache & Reload'}
              </button>

              <button
                type="button"
                onClick={() => this.setState({ showDetails: !this.state.showDetails })}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-transparent hover:bg-slate-800/50 text-slate-400 hover:text-slate-200 text-xs font-medium transition-colors ml-auto cursor-pointer"
              >
                {this.state.showDetails ? (
                  <>Hide Stack Trace <ChevronUp className="w-3.5 h-3.5" /></>
                ) : (
                  <>View Stack Trace <ChevronDown className="w-3.5 h-3.5" /></>
                )}
              </button>
            </div>

            {this.state.showDetails && (
              <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-4 max-h-72 overflow-y-auto font-mono text-[11px] text-slate-400 space-y-3">
                {errorStack && (
                  <div>
                    <span className="text-slate-500 font-semibold block mb-1">Stack Trace:</span>
                    <pre className="whitespace-pre-wrap">{errorStack}</pre>
                  </div>
                )}
                {componentStack && (
                  <div>
                    <span className="text-slate-500 font-semibold block mb-1">Component Stack:</span>
                    <pre className="whitespace-pre-wrap">{componentStack}</pre>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
