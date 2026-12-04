// Subscribers of the shared insets/frame store. One registry means a delivery
// that updates both the insets and the measured window frame emits a single
// React update.
const listeners = new Set<() => void>()

export const notifyInsetsCache = (): void => listeners.forEach(listener => listener())

export const subscribeToInsetsCache = (listener: () => void): (() => void) => {
  listeners.add(listener)

  return () => void listeners.delete(listener)
}
