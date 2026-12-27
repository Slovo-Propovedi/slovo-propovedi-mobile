import { useAction, useCtx } from '@reatom/npm-react'
import { useCallback } from 'react'
import { type SharedValue } from 'react-native-reanimated'
import { closePlayerSheetAction, openPlayerSheetAction } from 'entities/player'
import { useBarBottomPadding, useIsWideLayout } from 'shared/ui/layout'
import { type ContainerTransformChannels } from '../../lib/getContainerTransformStyle'
import { requestPlayPauseFocusOnKeyboardOpen } from '../../model/playerFocusRequest'
import { useFullscreenPanGesture } from '../../model/useFullscreenPanGesture'
import { useMiniPanGesture } from '../../model/useMiniPanGesture'

export interface UseExpandablePlayerGestureResult {
  /** Gesture-driven props the fullscreen sheet container consumes. */
  containerProps: {
    closeFullscreen: () => void
    panGesture: ReturnType<typeof useFullscreenPanGesture>
  }
  handleMiniTap: () => void
  miniPan: ReturnType<typeof useMiniPanGesture>
}

interface UseExpandablePlayerGestureInput {
  channels: ContainerTransformChannels
  disabled: boolean
  expanded: boolean
  progress: SharedValue<number>
  tabBarHeight: number
}

export const useExpandablePlayerGesture = ({
  channels,
  disabled,
  expanded,
  progress,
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

  const miniPan = useMiniPanGesture({
    isWideLayout,
    onOpen: open,
    progress,
    tabBarHeight,
    wideBottomInset,
  })
  const panGesture = useFullscreenPanGesture({
    channels,
    close,
    disabled,
    expanded,
    progress,
  })

  return {
    containerProps: {
      closeFullscreen: handleCloseFullscreen,
      panGesture,
    },
    handleMiniTap,
    miniPan,
  }
}
