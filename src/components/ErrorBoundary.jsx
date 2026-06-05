import { Component } from 'react';

/**
 * ErrorBoundary — catches uncaught render-time errors in any child subtree
 * and renders a recovery UI instead of a blank screen.
 *
 * Usage:
 *   <ErrorBoundary>
 *     <SomePotentiallyBrokenComponent />
 *   </ErrorBoundary>
 *
 * Or with a custom fallback:
 *   <ErrorBoundary fallback={<p>Something went wrong.</p>}>
 *     ...
 *   </ErrorBoundary>
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
    this.handleRetry = this.handleRetry.bind(this);
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('[Strata ErrorBoundary] Caught render error:', error, info?.componentStack);
  }

  handleRetry() {
    this.setState({ hasError: false, error: null });
  }

  render() {
    if (this.state.hasError) {
      // If a custom fallback was passed, use it
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Default recovery UI
      return (
        <div className="error-boundary-container">
          <div className="error-boundary-card">
            <div className="error-boundary-icon">⚠️</div>
            <h3 className="error-boundary-title">Something went wrong</h3>
            <p className="error-boundary-desc">
              {this.props.context
                ? `This ${this.props.context} failed to render.`
                : 'A section of this page failed to load.'}
            </p>
            {process.env.NODE_ENV === 'development' && this.state.error && (
              <pre className="error-boundary-detail">
                {this.state.error.message}
              </pre>
            )}
            <button className="error-boundary-retry-btn" onClick={this.handleRetry}>
              Try Again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
