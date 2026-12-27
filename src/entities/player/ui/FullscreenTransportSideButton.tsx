import Animated from 'react-native-reanimated'
import { playerTransportSlot } from 'shared/ui/layout'
import { COLORS } from 'shared/ui/theme'
import { PlayerControlButton } from './control-button/control-button'
import { PlayerControlButtonType } from './control-button/control-button.types'
import {
  type FullscreenTransportChrome,
  type FullscreenTransportSlotConfig,
} from './FullscreenControls.types'
import { getFullscreenSlotLayerProps } from './getFullscreenSlotLayerProps'

/**
 * One side (prev/next) transport slot of the fullscreen transport row: the
 * shared fixed-width slot column, its animated layer overrides and the seek /
 * track-switch control.
 * @param root0 - Side button props.
 * @param root0.buttonSize - Side glyph size.
 * @param root0.chrome - Persistent transport chrome overrides.
 * @param root0.dpadFocus - Native focus target of the control.
 * @param root0.isDisabled - Whether the boundary control is disabled.
 * @param root0.kind - Which side control (prev or next).
 * @param root0.onLongPressSeek - Long-press seek handler.
 * @param root0.onPressOutSeek - Seek release handler.
 * @param root0.slot - Slot layer configuration.
 * @param root0.toggleTrack - Track switch handler.
 */
export const FullscreenTransportSideButton = ({
  buttonSize,
  chrome,
  dpadFocus,
  isDisabled,
  kind,
  onLongPressSeek,
  onPressOutSeek,
  slot,
  toggleTrack,
}: {
  buttonSize: number
  chrome?: FullscreenTransportChrome
  dpadFocus?: Parameters<typeof PlayerControlButton>[0]['dpadFocus']
  isDisabled: boolean
  kind: 'next' | 'prev'
  onLongPressSeek?: (direction: 'backward' | 'forward') => void
  onPressOutSeek?: () => void
  slot?: FullscreenTransportSlotConfig
  toggleTrack: (dir: 'next' | 'prev') => Promise<void>
}) => (
  <Animated.View
    {...getFullscreenSlotLayerProps(slot)}
    ref={slot?.layerRef}
    style={[playerTransportSlot('side'), slot?.layerStyle]}
  >
    <PlayerControlButton
      size={buttonSize}
      dpadFocus={dpadFocus}
      isDisabled={isDisabled}
      onPressOut={onPressOutSeek}
      hitSlop={chrome?.buttonHitSlop}
      onPress={() => void toggleTrack(kind)}
      iconColorStyle={chrome?.iconColorStyle}
      color={chrome?.buttonColor ?? COLORS.white}
      type={kind === 'prev' ? PlayerControlButtonType.Prev : PlayerControlButtonType.Next}
      onLongPress={
        onLongPressSeek
          ? () => onLongPressSeek(kind === 'prev' ? 'backward' : 'forward')
          : undefined
      }
    />
  </Animated.View>
)
