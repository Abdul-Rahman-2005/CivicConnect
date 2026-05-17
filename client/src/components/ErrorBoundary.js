'use client';

import { Component } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

/**
 * Error Boundary — catches rendering errors and displays a fallback UI.
 * Prevents full-app crashes from individual component failures.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[ErrorBoundary]', error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[300px] p-8 text-center">
          <div className="w-16 h-16 rounded-2xl bg-brand-red/10 flex items-center justify-center mb-4">
            <AlertTriangle className="w-8 h-8 text-brand-red" />
          </div>
          <h2 className="text-lg font-extrabold text-brand-navy mb-1">Something went wrong</h2>
          <p className="text-sm text-brand-slate mb-4 max-w-md">
            {this.props.fallbackMessage || 'This section encountered an error. Try refreshing.'}
          </p>
          <button
            onClick={this.handleRetry}
            className="flex items-center gap-2 px-5 py-2.5 bg-brand-navy text-white rounded-xl text-sm font-bold hover:bg-brand-slate transition-all"
          >
            <RefreshCw className="w-4 h-4" />
            Try Again
          </button>
          {process.env.NODE_ENV !== 'production' && this.state.error && (
            <pre className="mt-4 p-3 bg-slate-50 rounded-lg text-[10px] text-brand-red max-w-lg overflow-auto text-left">
              {this.state.error.toString()}
            </pre>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}
