import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    // Update state so the next render will show the fallback UI.
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({
      error: error,
      errorInfo: errorInfo
    });
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      // You can render any custom fallback UI
      return (
        <div className="min-h-screen bg-neutral-950 text-neutral-100 p-8 flex flex-col items-center justify-center font-mono">
          <div className="bg-red-900/20 border border-red-500/50 p-6 rounded-xl max-w-4xl w-full">
            <h1 className="text-2xl text-red-400 font-bold mb-4">React App Crashed!</h1>
            <h2 className="text-lg text-white mb-2">{this.state.error && this.state.error.toString()}</h2>
            <details className="whitespace-pre-wrap text-sm text-neutral-400 mt-4 bg-black/50 p-4 rounded override-scrollbar">
              {this.state.errorInfo && this.state.errorInfo.componentStack}
            </details>
            <button 
              className="mt-6 bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded"
              onClick={() => window.location.reload()}
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children; 
  }
}

export default ErrorBoundary;
