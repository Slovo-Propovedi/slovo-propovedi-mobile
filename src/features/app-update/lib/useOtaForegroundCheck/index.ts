// Platform fallback - actual platform resolution handled by Metro
// Foreground OTA checks are native-only: web updates through its service worker.
export const useOtaForegroundCheck = (): void => {}
