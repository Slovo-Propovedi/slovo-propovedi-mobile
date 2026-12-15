import { createContext, useContext } from 'react'

export type FullscreenFocusClaimMode = 'none' | 'tv'

interface FullscreenTvFocusState {
  /** One-shot initial focus claim of the fullscreen player on TV. */
  claimsInitialFocus: boolean
  mode: FullscreenFocusClaimMode
  /** Spends the claim once focus has landed inside the player. */
  releaseInitialFocus: () => void
}

const DEFAULT_STATE: FullscreenTvFocusState = {
  claimsInitialFocus: false,
  mode: 'none',
  releaseInitialFocus: () => {},
}

const FullscreenTvFocusContext = createContext<FullscreenTvFocusState>(DEFAULT_STATE)

export const FullscreenTvFocusProvider = FullscreenTvFocusContext.Provider

/**
 * TV focus claim of the fullscreen player: the play/pause control takes the
 * first focus once the player has opened, then the claim is spent.
 * @returns Current claim state and its release callback.
 */
export const useFullscreenTvInitialFocus = (): FullscreenTvFocusState =>
  useContext(FullscreenTvFocusContext)
