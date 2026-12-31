import { getIsWideLayoutSync } from 'shared/ui/layout'
import { type ExpandArtworkFlight, getExpandArtworkFlight } from '../../lib/expandArtworkFlight'
import { getFullscreenArtworkFit } from '../../lib/fullscreenArtworkLayout'
import { getWidePlayerComposition } from '../../lib/wideFullscreenPlayerLayout'
import { type ExpandFlightGeometry } from '../../model/expandFlightContext'
import { getFullscreenMiddleArea } from '../FullscreenContent/useFullscreenCollapseStyles'
import { getMiniArtworkCenterXOffset, getMiniArtworkSize } from './miniArtworkSlot'

/**
 * Derives the complete expand-flight geometry from the shared pre-paint
 * channels. One helper for both the persistent cover and the pill-content ride
 * (the container geometry reads the same channels directly), so no layer can
 * compute a different sheet top or start slot at the same progress.
 * Worklet-safe.
 * @param channels - The provider's shared flight geometry channels.
 */
export const getExpandArtworkFlightFromChannels = (
  channels: ExpandFlightGeometry,
): ExpandArtworkFlight => {
  'worklet'
  const screenWidth = channels.screenWidthShared.value
  const fullScreenHeight = channels.fullScreenHeightShared.value
  const isWideLayout = getIsWideLayoutSync(screenWidth, fullScreenHeight, channels.forceWide)
  const wideBottomInset = channels.wideBottomInsetShared.value
  const middleAreaHeight = getFullscreenMiddleArea(
    { height: fullScreenHeight, width: screenWidth },
    wideBottomInset,
    channels.fontScaleShared.value,
  ).height
  const fit = getFullscreenArtworkFit({
    fontScale: channels.fontScaleShared.value,
    insetsLeft: channels.leftInsetShared.value,
    insetsRight: channels.rightInsetShared.value,
    insetsTop: channels.topInsetShared.value,
    middleAreaHeight,
    wide: isWideLayout,
    width: screenWidth,
  })
  const wideOffsetX = isWideLayout ? getWidePlayerComposition(screenWidth).offsetX : 0

  return getExpandArtworkFlight({
    barProgress: channels.barProgress.value,
    contentWidth: channels.contentWidthShared.value,
    fullCenterX: fit.centerX + wideOffsetX,
    fullCenterY: fit.centerY,
    fullScreenHeight,
    fullSize: fit.size,
    isWideLayout,
    middleAreaHeight,
    miniCenterXOffset: getMiniArtworkCenterXOffset(isWideLayout),
    miniSize: getMiniArtworkSize(isWideLayout),
    screenWidth,
    tabBarHeight: channels.tabBarHeightShared.value,
    wideBottomInset,
  })
}
