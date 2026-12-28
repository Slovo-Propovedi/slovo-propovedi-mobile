import { searchFocusMorphDriver } from 'widgets/search-island/@x/morphDrivers'
import { useMiniPillShiftTranslateY } from './useMiniPillShiftTranslateY'

/**
 * Shared drivers of the pill tuck/appearance shift. Cover, title and transport
 * read the SAME drivers (search-focus tuck and the compact ↔ wide layout
 * shift) so the persistent pill layers move together near the pill.
 * @param tabBarHeight - Measured height of the floating tab row.
 */
export const usePillTuckDrivers = (tabBarHeight: number) => ({
  focusProgress: searchFocusMorphDriver.progress,
  pillShift: useMiniPillShiftTranslateY(tabBarHeight),
})
