import { useNonTouchPlatform } from 'shared/lib/tv'
import { useIsWideLayout } from 'shared/ui/layout'
import { getMiniPillElementCount } from '../ui/ExpandablePlayer/miniPillFocusContext'
import { useMiniPillDpadGate } from './useMiniPillDpadGate'

/**
 * Shared mini-pill D-pad gate for the collapse rest: the pill's own controls
 * and the persistent transport both resolve their roving slots from it.
 * @param isCovered - Whether the fullscreen sheet covers (or hides) the pill.
 */
export const useExpandablePillFocusGate = (isCovered: boolean) => {
  const isWideLayout = useIsWideLayout()
  const isNonTouch = useNonTouchPlatform()

  return useMiniPillDpadGate({
    elementCount: getMiniPillElementCount({ isNonTouch, isWideLayout }),
    isCovered,
    isNonTouch,
  })
}
