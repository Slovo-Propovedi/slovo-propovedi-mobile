import { useSyncExternalStore } from 'react'
import { getSplashState, subscribeToSplashState } from './splashState'

/** Whether the native splash has been released; selects the root backdrop color. */
export const useSplashReleased = (): boolean =>
  useSyncExternalStore(subscribeToSplashState, () => getSplashState().released)
