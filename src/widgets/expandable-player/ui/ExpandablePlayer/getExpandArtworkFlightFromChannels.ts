import { getIsWideLayoutSync } from 'shared/ui/layout'
import { type ExpandArtworkFlight, getExpandArtworkFlight } from '../../lib/expandArtworkFlight'
import { type ExpandFlightGeometry } from '../../model/expandFlightContext'
import { getFullscreenArtworkSize } from '../FullscreenContent/expandedLayoutStyles'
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

  return getExpandArtworkFlight({
    barProgress: channels.barProgress.value,
    contentWidth: channels.contentWidthShared.value,
    fullScreenHeight,
    fullSize: getFullscreenArtworkSize(screenWidth, middleAreaHeight),
    isWideLayout,
    middleAreaHeight,
    miniCenterXOffset: getMiniArtworkCenterXOffset(isWideLayout),
    miniSize: getMiniArtworkSize(isWideLayout),
    screenWidth,
    tabBarHeight: channels.tabBarHeightShared.value,
    wideBottomInset,
  })
}
