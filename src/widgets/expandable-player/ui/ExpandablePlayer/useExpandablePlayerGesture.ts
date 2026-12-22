import { useAction, useCtx } from '@reatom/npm-react'
import { useCallback, useState } from 'react'
import { type SharedValue } from 'react-native-reanimated'
import { closePlayerSheetAction, openPlayerSheetAction } from 'entities/player'
import { useBarBottomPadding, useIsWideLayout } from 'shared/ui/layout'
import { requestPlayPauseFocusOnKeyboardOpen } from '../../model/playerFocusRequest'
import { useFullscreenPanGesture } from '../../model/useFullscreenPanGesture'
import { useMiniPanGesture } from '../../model/useMiniPanGesture'

interface UseExpandablePlayerGestureInput {
  disabled: boolean
  expanded: boolean
  progress: SharedValue<number>
  screenHeight: number
  tabBarHeight: number
}

interface UseExpandablePlayerGestureResult {
  /** Gesture-driven props the fullscreen sheet container consumes. */
  containerProps: {
    closeFullscreen: () => void
    onPreMountConsumed: () => void
    panGesture: ReturnType<typeof useFullscreenPanGesture>
    preMounted: boolean
  }
  handleMiniTap: () => void
  miniPan: ReturnType<typeof useMiniPanGesture>
}

export const useExpandablePlayerGesture = ({
  disabled,
  expanded,
  progress,
  screenHeight,
  tabBarHeight,
}: UseExpandablePlayerGestureInput): UseExpandablePlayerGestureResult => {
  // The sheet actions are only ever invoked by these gestures, so the hook owns
  // them instead of threading two callbacks through every caller.
  const ctx = useCtx()
  const open = useAction(openPlayerSheetAction)
  const close = useAction(closePlayerSheetAction)
  // The mini pill's resting edge lives at the screen bottom in the wide layout;
  // the same chrome bottom padding the islands row uses supplies it.
  const isWideLayout = useIsWideLayout()
  const wideBottomInset = useBarBottomPadding()

  const handleMiniTap = useCallback(() => {
    if (expanded) return
    requestPlayPauseFocusOnKeyboardOpen(ctx)
    void open()
  }, [ctx, expanded, open])

  const handleCloseFullscreen = useCallback(() => {
    if (expanded) void close()
  }, [close, expanded])

  // The mini drag reveals the content before the release decides to open, so
  // the sheet never grows empty. A non-opening drag clears it on gesture end
  // (the content unmounts immediately at rest); on the open path the atom
  // absorbs it and `onPreMountConsumed` clears the flag once `expanded` lands.
  // AppState resume clears it through the same consumed callback.
  const [preMounted, setPreMounted] = useState(false)
  const handlePreMount = useCallback(() => setPreMounted(true), [])
  const handlePreMountEnd = useCallback(() => setPreMounted(false), [])

  const miniPan = useMiniPanGesture({
    isWideLayout,
    onOpen: open,
    onPreMount: handlePreMount,
    onPreMountEnd: handlePreMountEnd,
    progress,
    tabBarHeight,
    wideBottomInset,
  })
  const panGesture = useFullscreenPanGesture({
    close,
    disabled,
    expanded,
    progress,
    screenHeight,
  })

  return {
    containerProps: {
      closeFullscreen: handleCloseFullscreen,
      onPreMountConsumed: handlePreMountEnd,
      panGesture,
      preMounted,
    },
    handleMiniTap,
    miniPan,
  }
}
