import { forwardRef } from 'react'
import { type ViewInstance } from 'react-native'
import { useNonTouchPlatform } from 'shared/lib/tv'
import { useIsWideLayout } from 'shared/ui/layout'
import { useMiniPillDpadGate } from '../../lib/useMiniPillDpadGate'
import { getMiniPillElementCount } from './miniPillFocusContext'
import { type MiniPlayerProps } from './MiniPlayerProps'
import { MiniPlayerView } from './MiniPlayerView'

const MiniPlayerWithOwnGate = forwardRef<ViewInstance, MiniPlayerProps>((props, ref) => {
  const isWideLayout = useIsWideLayout()
  const isNonTouch = useNonTouchPlatform()
  const focusGate = useMiniPillDpadGate({
    elementCount: getMiniPillElementCount({ isNonTouch, isWideLayout }),
    isCovered: props.isCovered,
    isNonTouch,
  })

  return <MiniPlayerView {...props} ref={ref} focusGate={focusGate} />
})
MiniPlayerWithOwnGate.displayName = 'MiniPlayerWithOwnGate'

export const MiniPlayer = forwardRef<ViewInstance, MiniPlayerProps>((props, ref) =>
  props.focusGate ? (
    <MiniPlayerView {...props} ref={ref} focusGate={props.focusGate} />
  ) : (
    <MiniPlayerWithOwnGate {...props} ref={ref} />
  ),
)
MiniPlayer.displayName = 'MiniPlayer'
