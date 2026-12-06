import React from 'react';
import { PhoneCall, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center space-y-4 shadow-sm">
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
              Something went wrong
            </h1>
            <p className="text-base text-slate-600 dark:text-slate-300">
              Please refresh the page to continue checking messages and numbers safely.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-1">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Reload ScamBrake</span>
              </button>
              <a
                href="tel:1930"
                className="min-h-[44px] px-5 py-2.5 rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-red-800 dark:text-red-200 text-sm font-semibold inline-flex items-center justify-center gap-2"
              >
                <PhoneCall className="w-4 h-4" aria-hidden="true" />
                <span>Call 1930</span>
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
