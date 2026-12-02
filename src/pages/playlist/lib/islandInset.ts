import { Platform } from 'react-native'
import { SLIDER_REST_INSET } from 'shared/ui'

// The islands live inside the native header, which already pads its subviews.
// The margin is therefore a static per-platform top-up to the content gutter,
// known before the first paint — a runtime `measureInWindow` correction landed
// a frame late and visibly shifted the island:
// - Android AppCompat Toolbar: `contentInsetStart` defaults to 16dp.
// - iOS UINavigationBar: directional layout margins are ~16pt. The system back
//   button's wider leading extent does not apply here — these screens supply
//   their own `headerLeft` island.
const ANDROID_TOOLBAR_SIDE_INSET = 16
const IOS_NAVIGATION_BAR_SIDE_INSET = 16

export const NATIVE_HEADER_SIDE_INSET = Platform.select<number>({
  android: ANDROID_TOOLBAR_SIDE_INSET,
  default: IOS_NAVIGATION_BAR_SIDE_INSET,
})

/**
 * Tops the native header inset up to the content gutter.
 * @param nativeSideInset - Side padding the native header already applies.
 * @param targetGap - Desired final screen-edge gap.
 */
export const getIslandMargin = (nativeSideInset: number, targetGap: number): number =>
  Math.max(0, targetGap - nativeSideInset)

export const ISLAND_MARGIN = getIslandMargin(NATIVE_HEADER_SIDE_INSET, SLIDER_REST_INSET)
