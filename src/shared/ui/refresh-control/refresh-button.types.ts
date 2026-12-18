/**
 * Cross-platform refresh button props. Web reads the reload handler and
 * refreshing state from `RefreshContext` (the matching `PullToRefresh`).
 * Native has no context there (touch devices pull directly), so Android TV
 * receives the screen's own reload state via props.
 */
export interface RefreshButtonProps {
  /** Screen reload handler; required to render the button on TV. */
  onRefresh?: () => Promise<void> | void
  /** Whether the screen reload is running. */
  refreshing?: boolean
}
