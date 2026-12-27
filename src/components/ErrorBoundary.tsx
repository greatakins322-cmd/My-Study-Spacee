import React from 'react';
import { RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let readable = 'Something went wrong while displaying this view.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed?.error) readable = parsed.error;
    } catch {
      if (error.message && error.message.length < 180) readable = error.message;
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error) {
    console.error('App ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFFDFC] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E8E5EA] rounded-2xl p-6 text-center">
            <h2 className="text-lg font-bold text-[#242126] mb-2">Unable to load view</h2>
            <p className="text-sm text-[#77717D] mb-5">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#4B0B78] text-white text-sm font-semibold hover:bg-[#2D0648] transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
