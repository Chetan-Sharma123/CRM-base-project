import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[ErrorBoundary]', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="auth-wrapper">
          <div className="auth-card text-center">
            <i className="bi bi-exclamation-triangle-fill text-danger fs-1 mb-3 d-block" />
            <h3 className="mb-2">Something went wrong</h3>
            <p className="text-muted small mb-4">{this.state.message}</p>
            <div className="d-grid gap-2">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={this.handleReset}
              >
                Try Again
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => window.location.assign('/')}
              >
                Reload Application
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
