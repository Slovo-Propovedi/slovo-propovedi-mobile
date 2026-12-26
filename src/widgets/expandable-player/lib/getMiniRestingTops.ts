import { getRestingContainerStyle } from './getRestingContainerStyle'

interface MiniRestingTopsInput {
  contentWidth: number
  fullScreenHeight: number
  isWideLayout: boolean
  screenWidth: number
  tabBarHeight: number
  wideBottomInset: number
}

/**
 * Resting mini-pill tops for both bar states, derived once for the geometry
 * guard and the resting styles.
 * @param input - Chrome geometry inputs.
 * @param input.contentWidth - Chrome content width the compact pill is sized from.
 * @param input.fullScreenHeight - Full device screen height.
 * @param input.isWideLayout - Whether the wide layout applies.
 * @param input.screenWidth - Live window width.
 * @param input.tabBarHeight - Measured height of the floating tab row.
 * @param input.wideBottomInset - Chrome bottom padding, the wide pill's rest line.
 */
export const getMiniRestingTops = ({
  contentWidth,
  fullScreenHeight,
  isWideLayout,
  screenWidth,
  tabBarHeight,
  wideBottomInset,
}: MiniRestingTopsInput) => {
  const restingTop = (barCollapsed: boolean) =>
    getRestingContainerStyle({
      barCollapsed,
      contentWidth,
      expanded: false,
      fullScreenHeight,
      isWideLayout,
      screenWidth,
      tabBarHeight,
      wideBottomInset,
    }).top

  return { collapsed: restingTop(true), expanded: restingTop(false) }
}
