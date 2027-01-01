import { Pressable, type StyleProp, type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle } from 'react-native-reanimated'
import { hapticLight } from 'shared/lib/haptics'
import { type AnchorRect } from 'shared/ui/menu'
import { styles } from './PlayerMenu.styles'

const BACKDROP_TEST_ID = 'player-menu-backdrop'

/**
 * Pressable dim backdrop of the player menu: covers the whole viewport and
 * closes the menu on press. The backdrop is positioned against the anchor's
 * wrapper (menuContainer), so the insets are derived from the measured anchor
 * and the window; before the first measure a wide fallback span is kept.
 * @param props - Anchor geometry, open state, viewport size and close trigger.
 * @param props.anchor - Anchor rect in window coordinates (null before measure).
 * @param props.dimStyle - Animated dim opacity style.
 * @param props.isOpen - Whether the menu is open (gates pointer events).
 * @param props.onClose - Guarded close trigger on press.
 * @param props.viewportHeight - Window height in px.
 * @param props.viewportWidth - Window width in px.
 */
export const PlayerMenuBackdrop = ({
  anchor,
  dimStyle,
  isOpen,
  onClose,
  viewportHeight,
  viewportWidth,
}: {
  anchor: AnchorRect | null
  dimStyle: StyleProp<AnimatedStyle<ViewStyle>>
  isOpen: boolean
  onClose: () => void
  viewportHeight: number
  viewportWidth: number
}) => {
  const backdropInset = anchor
    ? {
        bottom: anchor.y + anchor.height - viewportHeight,
        left: -anchor.x,
        right: anchor.x + anchor.width - viewportWidth,
        top: -anchor.y,
      }
    : styles.backdropFallbackInset

  return (
    <Animated.View
      testID={BACKDROP_TEST_ID}
      pointerEvents={isOpen ? 'auto' : 'none'}
      style={[styles.backdrop, backdropInset, dimStyle]}
    >
      <Pressable
        tabIndex={-1}
        focusable={false}
        onPress={onClose}
        onPressIn={hapticLight}
        style={styles.backdropPressable}
      />
    </Animated.View>
  )
}
