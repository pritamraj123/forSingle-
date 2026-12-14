import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Kuch technical gadbad ho gayi!',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught app error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0D0A1A] text-[#F7F4FF] flex items-center justify-center p-6 halftone-bg">
          <div className="comic-card max-w-md w-full rounded-2xl p-8 text-center">
            <div className="text-5xl mb-4">😭</div>
            <h2 className="text-2xl font-bold mb-2">Arre Bhagwan! Crash Ho Gaya!</h2>
            <p className="text-sm text-[#C4B5FD] mb-6 leading-relaxed">
              Lagta hai server ko bhi heartbreak ho gaya. Ek baar page reload karke dekho yaar!
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="comic-btn px-5 py-2.5 rounded-xl bg-[#FF2E93] text-white font-semibold text-sm cursor-pointer"
            >
              Reload Karo 🔄
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
