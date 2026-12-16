interface SplashState {
  contentHydrated: boolean
  released: boolean
  screenLaidOut: boolean
  themeHydrated: boolean
}

const INITIAL_SPLASH_STATE: SplashState = {
  contentHydrated: false,
  released: false,
  screenLaidOut: false,
  themeHydrated: false,
}

let state = INITIAL_SPLASH_STATE
const listeners = new Set<() => void>()

const updateState = (patch: Partial<SplashState>): void => {
  const next = { ...state, ...patch }
  if (
    next.contentHydrated === state.contentHydrated &&
    next.released === state.released &&
    next.screenLaidOut === state.screenLaidOut &&
    next.themeHydrated === state.themeHydrated
  )
    return

  state = next
  for (const listener of listeners) listener()
}

export const markSplashContentHydrated = (): void => updateState({ contentHydrated: true })
export const markSplashScreenLaidOut = (): void => updateState({ screenLaidOut: true })
export const markSplashThemeHydrated = (): void => updateState({ themeHydrated: true })
export const markSplashReleased = (): void => updateState({ released: true })

export const getSplashState = (): SplashState => state

export const subscribeToSplashState = (listener: () => void): (() => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const resetSplashStateForTests = (): void => {
  state = INITIAL_SPLASH_STATE
  for (const listener of listeners) listener()
}
