// Platform fallback - actual platform resolution handled by Metro
// Release foreground checks are native-only: web updates through its service worker.
export const useReleaseForegroundCheck = (): void => {}
