import { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { searchFocusMorphDriver } from 'widgets/search-island/@x/morphDrivers'
import { useAtomMorphDriver } from 'shared/lib/hooks/useAtomMorphDriver'
import { MINI_PILL_TUCK_DISTANCE } from '../../lib/getMiniPlayerGeometry'
import { useMiniPillShiftTranslateY } from '../../lib/useMiniPillShiftTranslateY'
import { useMiniPillFade } from '../../model/useMiniPillFade'
import { useMiniPlayerMount } from '../../model/useMiniPlayerMount'

/**
 * The collapsed pill's tuck presentation: focus slide + fade, chrome layout
 * shift, mount lifetime and the composed translateY style.
 * @param isHidden - Whether the focused search field hides the pill.
 * @param tabBarHeight - Measured height of the floating tab row.
 */
export const useMiniPillTuck = (isHidden: boolean, tabBarHeight: number) => {
  const { progress: focusProgress, settled: focusSettled } =
    useAtomMorphDriver(searchFocusMorphDriver)
  const pillOpacity: SharedValue<number> = useMiniPillFade(isHidden, focusProgress)
  const isMounted = useMiniPlayerMount(isHidden)
  const pillShift = useMiniPillShiftTranslateY(tabBarHeight)
  const tuckStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: MINI_PILL_TUCK_DISTANCE * focusProgress.value + pillShift.value }],
  }))

  return { focusSettled, isMounted, pillOpacity, tuckStyle }
}
