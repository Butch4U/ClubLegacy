import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error instanceof Error ? error.message : 'Unexpected display error',
    };
  }

  componentDidCatch(error: unknown) {
    console.error('Club Legacy ErrorBoundary caught error:', error);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-full w-full overflow-y-auto modal-scroll-body bg-[#060B16] text-slate-100 flex flex-col p-6">
          <div className="w-full max-w-md mx-auto my-auto rounded-2xl border border-[#1B2D52] bg-[#0B1325] p-6 text-center space-y-4 shadow-2xl">
            <h1 className="font-display text-2xl font-bold text-white">Club Legacy</h1>
            <p className="text-sm text-slate-300">
              A temporary display issue interrupted the session. Your career progress is safely saved.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full py-2.5 px-4 rounded-lg bg-[#0088FF] hover:bg-[#1A9BFF] text-white font-bold text-sm transition-colors"
            >
              Reload Game
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
