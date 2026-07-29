import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = { children: ReactNode }
type State = { error: Error | null }

export class AppErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('App crash', error, info.componentStack)
  }

  render() {
    if (this.state.error) {
      return (
        <main className="shell gate-shell">
          <h1>Что-то сломалось</h1>
          <p>Обнови страницу — сохранение в браузере обычно на месте.</p>
          <button type="button" className="primary" onClick={() => window.location.reload()}>
            Обновить
          </button>
        </main>
      )
    }
    return this.props.children
  }
}
