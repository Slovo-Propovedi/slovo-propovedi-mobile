export interface FakePointerMedia {
  listenerCount: () => number
  restore: () => void
  set: (next: Partial<{ fine: boolean; hover: boolean }>) => void
}

interface PointerState {
  fine: boolean
  hover: boolean
}

const FINE_QUERY = '(pointer: fine)'
const HOVER_QUERY = '(hover: hover)'

/**
 * Installs a fake `window.matchMedia` whose pointer/hover queries are
 * controllable and emit `change` to registered listeners, so tests can verify
 * reactive platform gates in both directions without a reload.
 * @param initial - Initial fine-pointer/hover capability state.
 */
export const installFakePointerMedia = (initial: PointerState): FakePointerMedia => {
  const originalWindow = globalThis.window
  const state = { ...initial }
  const listeners = new Map<string, Set<() => void>>()

  const matchMedia = (query: string) => ({
    addEventListener: (_event: string, listener: () => void) => {
      const queryListeners = listeners.get(query) ?? new Set<() => void>()
      queryListeners.add(listener)
      listeners.set(query, queryListeners)
    },
    matches: query === FINE_QUERY ? state.fine : query === HOVER_QUERY ? state.hover : false,
    media: query,
    removeEventListener: (_event: string, listener: () => void) => {
      listeners.get(query)?.delete(listener)
    },
  })

  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { matchMedia },
    writable: true,
  })

  return {
    listenerCount: () =>
      Array.from(listeners.values()).reduce(
        (count, queryListeners) => count + queryListeners.size,
        0,
      ),
    restore: () => {
      Object.defineProperty(globalThis, 'window', {
        configurable: true,
        value: originalWindow,
        writable: true,
      })
    },
    set: next => {
      Object.assign(state, next)
      for (const queryListeners of listeners.values())
        for (const listener of queryListeners) listener()
    },
  }
}
