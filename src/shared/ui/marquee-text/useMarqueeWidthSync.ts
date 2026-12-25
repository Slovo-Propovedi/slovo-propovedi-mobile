import { type SharedValue, useAnimatedReaction } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'

interface MarqueeWidthSyncParams {
  applyNeedsRepeat: (containerW: number, textW: number) => void
  containerWidth: SharedValue<number>
  textWidth: SharedValue<number>
  viewportWidth?: SharedValue<number>
}

// A JS write to `textWidth` reaches the UI runtime asynchronously, so a
// container event handled in between reads 0 and latches `needsRepeat` false
// with nothing left to re-evaluate until the next container layout. Re-run the
// JS evaluation from the UI thread once either width is visible there.
export const useMarqueeWidthSync = ({
  applyNeedsRepeat,
  containerWidth,
  textWidth,
  viewportWidth,
}: MarqueeWidthSyncParams) => {
  useAnimatedReaction(
    () => textWidth.value,
    (width, previousWidth) => {
      if (width <= 0 || width === previousWidth) return
      scheduleOnRN(applyNeedsRepeat, containerWidth.value, width)
    },
  )

  useAnimatedReaction(
    () => (viewportWidth ? viewportWidth.value : 0),
    width => {
      if (viewportWidth && width > 0) scheduleOnRN(applyNeedsRepeat, width, textWidth.value)
    },
  )
}
