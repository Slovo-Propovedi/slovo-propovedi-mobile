// Event-time snapshot of the app's wide-layout signal. The root layout syncs it
// from `useIsWideLayout`, so the tab-cycle controller and slider exits read the
// same rule as the rendered chrome without importing UI code.
let currentWideLayout = false

/**
 * Publishes the current layout mode to the event-time tab-cycle helpers.
 * @param isWide - True on the wide (tablet/desktop/TV) layout.
 */
export const setWebTabCycleWideLayout = (isWide: boolean): void => {
  currentWideLayout = isWide
}

/**
 * Wide-layout signal read by keyboard-event handlers.
 * @returns True when the page uses the wide layout.
 */
export const readWebTabCycleWideLayout = (): boolean => currentWideLayout
