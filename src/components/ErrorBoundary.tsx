// The app-wide safety net: if a screen ever throws while drawing, show a friendly
// message with a way back instead of a blank purple page. It only replaces what's
// drawn. It resets when the page changes (see ScreenBoundary).

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { BOUNDARY_TEXT } from './errorText';
import './ErrorBoundary.css';

interface Props {
  page: string;
  children: ReactNode;
}
interface State {
  failed: boolean;
  page: string;
}
class Boundary extends Component<Props, State> {
  state: State = { failed: false, page: this.props.page };

  static getDerivedStateFromError(): Partial<State> {
    return { failed: true };
  }

  // Another page: try again. Only a failure is cleared; what's drawn stays, so the class clock
  // keeps its day from screen to screen.
  static getDerivedStateFromProps({ page }: Props, state: State): State | null {
    return page === state.page ? null : { failed: false, page };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // For the browser's console only (nothing is sent anywhere).
    console.error('Screen error:', error, info.componentStack);
  }

  render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="oops" role="alert">
        <h1 className="oops__title">{BOUNDARY_TEXT.title}</h1>
        <p>{BOUNDARY_TEXT.body}</p>
        <div className="oops__buttons">
          <button type="button" className="oops__btn" onClick={() => window.history.back()}>
            {BOUNDARY_TEXT.back}
          </button>
          <a className="oops__btn oops__btn--soft" href={import.meta.env.BASE_URL}>
            {BOUNDARY_TEXT.home}
          </a>
        </div>
      </main>
    );
  }
}

/** Moving to another page clears a failure. */
export function ScreenBoundary({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return <Boundary page={pathname}>{children}</Boundary>;
}
