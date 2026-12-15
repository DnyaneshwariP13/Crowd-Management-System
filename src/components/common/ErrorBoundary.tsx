import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = {
    hasError: false,
  };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    // Avoid logging sensitive payloads; log error name/message only in dev
    if (import.meta.env.DEV) {
      console.error('Unhandled application error:', error.message, errorInfo);
    }
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
    window.location.assign('/');
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-screen flex-col items-center justify-center bg-background p-6 text-center">
          <div className="max-w-md space-y-4 rounded-lg border bg-card p-8 shadow-sm">
            <h1 className="text-xl font-semibold text-foreground">
              Something went wrong
            </h1>
            <p className="text-sm text-muted-foreground">
              An unexpected rendering error occurred. Reload the application to
              continue.
            </p>
            <Button onClick={this.handleReset}>Reload Application</Button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
