"use client";

import { Component, ReactNode } from "react";
import { RefreshCw, AlertTriangle } from "lucide-react";

type Props = {
  children: ReactNode;
  fallback?: ReactNode;
  onReset?: () => void;
  sectionName?: string;
};

type State = {
  hasError: boolean;
  error: Error | null;
};

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error(`[ErrorBoundary:${this.props.sectionName || "unknown"}]`, error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <div className="glass-card p-8 text-center">
          <AlertTriangle className="w-10 h-10 text-red-500 mx-auto mb-4" />
          <h3 className="font-headline-lg text-[18px] uppercase text-white mb-2">
            Section Unavailable
          </h3>
          <p className="text-xs text-on-surface uppercase tracking-widest mb-6 max-w-md mx-auto">
            {this.state.error?.message || "Something went wrong loading this section."}
          </p>
          <button
            onClick={this.handleReset}
            className="btn-primary px-6 py-2 text-xs font-bold uppercase tracking-widest flex items-center gap-2 mx-auto"
          >
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
