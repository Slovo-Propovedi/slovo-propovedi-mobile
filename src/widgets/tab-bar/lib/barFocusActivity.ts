// The tab bar draws its own focus rings (`useTabFocusRing`), and a native focus
// arrival carries no cause: the Android focus engine re-homes a removed
// screen's focus onto the first still-attached focusable view — a tab — when a
// nested route pushes that screen away, and the fork dispatches it to JS as an
// ordinary focus event. The pathname of the last focus event the bar saw is the
// only JS-visible separator between such restorations and real key focus: a
// restoration always follows a route change, a key press never does.

let lastFocusActivityPathname: null | string = null

/**
 * True when the route changed after the bar last saw a focus event, so the
 * incoming focus is a transition artifact, not a key press.
 * @param pathname - Current pathname of the route the bar renders.
 */
export const isBarFocusActivityStale = (pathname: string): boolean =>
  lastFocusActivityPathname !== null && lastFocusActivityPathname !== pathname

/**
 * Seeds the baseline with the bar's own route, before any focus happened.
 * @param pathname - Current pathname of the route the bar renders.
 */
export const initBarFocusActivity = (pathname: string): void => {
  if (lastFocusActivityPathname !== null) return

  lastFocusActivityPathname = pathname
}

/**
 * Re-baselines on every focus event the bar sees, suppressed ones included.
 * @param pathname - Current pathname of the route the bar renders.
 */
export const markBarFocusActivity = (pathname: string): void => {
  lastFocusActivityPathname = pathname
}

export const resetBarFocusActivity = (): void => {
  lastFocusActivityPathname = null
}
