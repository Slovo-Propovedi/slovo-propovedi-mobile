import { type DpadFocusTarget } from 'shared/lib/tv'
import { useIsWideLayout } from 'shared/ui/layout'
import { usePlayerFocusTarget } from '../../lib/usePlayerFocusTarget'
import { type FullscreenControlsFocus } from '../FullscreenContent/fullscreenControlsFocus.types'
import { useFullscreenTvInitialFocus } from '../FullscreenContent/fullscreenTvFocusContext'
import { MINI_PILL_FOCUS_SLOTS, useMiniPillFocusTarget } from './miniPillFocusContext'

interface PersistentTransportFocusInput {
  expanded: boolean
  focusChain?: FullscreenControlsFocus
  isExpandedSettled: boolean
}

/**
 * Active focus slots of the single persistent transport: the mini-pill D-pad
 * gate while collapsed (compact play only; wide prev/play/next), the fullscreen
 * controls chain while expanded, with the TV one-shot initial claim and the web
 * keyboard-open autofocus landing on the persistent play button.
 * @param input - Current rest and fullscreen focus chain.
 * @param input.expanded - Whether the fullscreen player is open.
 * @param input.focusChain - Fullscreen controls focus chain (TV).
 * @param input.isExpandedSettled - Whether the expand flight has settled.
 */
export const usePersistentTransportFocus = ({
  expanded,
  focusChain,
  isExpandedSettled,
}: PersistentTransportFocusInput) => {
  const isWideLayout = useIsWideLayout()
  const { claimsInitialFocus, mode, releaseInitialFocus } = useFullscreenTvInitialFocus()
  const compactPlay = useMiniPillFocusTarget(MINI_PILL_FOCUS_SLOTS.compactPlay)
  const widePrev = useMiniPillFocusTarget(MINI_PILL_FOCUS_SLOTS.prev)
  const widePlay = useMiniPillFocusTarget(MINI_PILL_FOCUS_SLOTS.play)
  const wideNext = useMiniPillFocusTarget(MINI_PILL_FOCUS_SLOTS.next)
  const playChain = focusChain?.play
  const playFocusRef = usePlayerFocusTarget('playPause', playChain?.ref, isExpandedSettled, true)
  const hasPlaySlots = mode !== 'none' || focusChain !== undefined
  const fullscreenPlay: DpadFocusTarget | undefined = hasPlaySlots
    ? {
        ...playChain,
        hasTVPreferredFocus: mode === 'none' ? undefined : claimsInitialFocus && isExpandedSettled,
        onFocus: event => {
          playChain?.onFocus?.(event)
          releaseInitialFocus()
        },
        ref: playFocusRef,
      }
    : undefined
  const hiddenSideFocus: DpadFocusTarget = { focusable: false }

  if (expanded)
    return {
      focusSlots: { next: focusChain?.next, play: fullscreenPlay, prev: focusChain?.prev },
      isWideLayout,
    }

  if (isWideLayout)
    return { focusSlots: { next: wideNext, play: widePlay, prev: widePrev }, isWideLayout }

  return {
    focusSlots: { next: hiddenSideFocus, play: compactPlay, prev: hiddenSideFocus },
    isWideLayout,
  }
}
