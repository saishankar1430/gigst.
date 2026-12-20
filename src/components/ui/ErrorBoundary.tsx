import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from './Button';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('GigST ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-2xl bg-[#16181D] border border-[#F04452]/35 p-6 text-center space-y-4">
            <div className="mx-auto h-11 w-11 rounded-full bg-[#F04452]/15 text-[#F04452] flex items-center justify-center">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h1 className="font-display text-xl font-bold text-[#F6F5F2]">
              Something went wrong
            </h1>
            <p className="text-xs text-[#A5A8B0] leading-relaxed break-words">
              {this.state.message}
            </p>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
            >
              Reload GigST
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
