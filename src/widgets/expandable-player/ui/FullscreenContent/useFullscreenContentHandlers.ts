import { useCtx } from '@reatom/npm-react'
import { useCallback } from 'react'
import { requestExpandFocusOnKeyboardClose } from '../../model/playerFocusRequest'
import { resetQueuePagerToQueue } from '../../model/queuePagerState'

/**
 * Stable callbacks for the fullscreen player, so the memoized layers skip
 * re-renders on unrelated parent ticks (the content re-renders per position tick).
 * @param handleCollapse - Collapse cascade for the current session.
 * @param onClose - Collapses the player out of fullscreen.
 * @param setShowDetails - Setter that shows the «Подробнее» overlay.
 * @param setShowPlaylist - Setter of the inline queue mode.
 * @param setShowSoundSettings - Setter that shows the sound-settings sheet.
 */
export const useFullscreenContentHandlers = (
  handleCollapse: (onClose: () => void) => void,
  onClose: () => void,
  setShowDetails: (show: boolean) => void,
  setShowPlaylist: (show: boolean) => void,
  setShowSoundSettings: (show: boolean) => void,
) => {
  const ctx = useCtx()

  return {
    handleBackToCover: useCallback(() => {
      resetQueuePagerToQueue(ctx, false)
      setShowPlaylist(false)
    }, [ctx, setShowPlaylist]),
    handleCloseSoundSettings: useCallback(
      () => setShowSoundSettings(false),
      [setShowSoundSettings],
    ),
    handleCollapsePress: useCallback(() => {
      handleCollapse(() => {
        requestExpandFocusOnKeyboardClose(ctx)
        onClose()
      })
    }, [ctx, handleCollapse, onClose]),
    handleOpenDetails: useCallback(() => setShowDetails(true), [setShowDetails]),
    handleOpenSoundSettings: useCallback(() => setShowSoundSettings(true), [setShowSoundSettings]),
  }
}
