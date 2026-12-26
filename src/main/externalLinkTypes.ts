/** What opening an address outside the app needs. */
export interface ExternalLinkDeps {
  /** Opens an address in the system's default app for it; rejects when the system refuses. */
  open: (address: string) => Promise<void>
  /** Logs a refused open. */
  warn: (message: string, error: unknown) => void
}

/** The answer to every page asking for a new window: none opens in the app. */
export interface WindowOpenDenied {
  action: 'deny'
}
