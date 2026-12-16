import { Ionicons } from '@expo/vector-icons'
import { Platform, StyleSheet } from 'react-native'
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { GlassSurface } from 'shared/ui'
import { TAB_BAR_ISLAND_HEIGHT_EXPANDED } from 'shared/ui/layout'
import { PressableButton } from 'shared/ui/pressable-button'
import { RADIUSES, useTheme } from 'shared/ui/theme'

const CANCEL_LABEL = 'Закрыть поиск'
// The thin-stroke glyph fills ~80% of the circle, leaving ~6dp breathing room
// per side at the compact 60dp size.
const getIconSize = (circleSize: number) => Math.round(circleSize * 0.8)

/**
 * The round glass circle beside the page search field. It stays pinned to the
 * row's right edge and gates pointer/a11y with its active state, so a web press
 * is never eaten by a blur-unmount. Only its opacity is driven by the row's
 * morph clock: the field's animated right margin decides how much space the
 * slot owns, so the growing field edge paints over the fading circle (the field
 * carries the higher zIndex) instead of the circle sliding out beside it.
 * An inactive circle is hidden from assistive tech — it is not a disabled
 * control the user can reach, it simply is not there.
 * @param root0 - Component props.
 * @param root0.isActive - Whether the field is focused or holds text and the button is live.
 * @param root0.nextFocusLeft - Explicit D-pad Left target (the search field tag).
 * @param root0.onPress - Clearing handler owned by the field.
 * @param root0.progress - Shared 0→1 slot progress owned by the field row.
 * @param root0.size - Circle diameter (and its slot height) from the field height.
 */
export const SearchFieldCancelButton = ({
  isActive,
  nextFocusLeft,
  onPress,
  progress,
  size = TAB_BAR_ISLAND_HEIGHT_EXPANDED,
}: {
  isActive: boolean
  nextFocusLeft?: number
  onPress: () => void
  progress: SharedValue<number>
  size?: number
}) => {
  const { currentTheme, isLight } = useTheme()
  const slotStyle = useAnimatedStyle(() => ({ opacity: progress.value }))

  return (
    <Animated.View
      aria-hidden={!isActive}
      testID='search-cancel-slot'
      style={[styles.slot, slotStyle]}
      pointerEvents={isActive ? 'auto' : 'none'}
    >
      <PressableButton
        onPress={onPress}
        disabled={!isActive}
        nextFocusLeft={nextFocusLeft}
        accessibilityLabel={CANCEL_LABEL}
        style={[styles.button, { height: size, width: size }]}
        // Web: a pointerdown on the circle blurs the input, React re-renders
        // the now-inactive button before mouseup, and the click is lost.
        // Cancelling the press keeps focus, so the click still lands.
        onPointerDown={event => {
          if (Platform.OS === 'web') event.preventDefault()
        }}
      >
        {/* This circle sits inside the page's own Android blur target: a real
            page blur would blur itself and crash in HWUI (see `SearchPageField`). */}
        <GlassSurface isLight={isLight} blurTarget={null} radius={RADIUSES.round} />
        <Ionicons name='close-outline' size={getIconSize(size)} color={currentTheme.textMuted} />
      </PressableButton>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Pinned to the row's right edge: the field margin, not this box, animates the
  // reserved slot, so the circle never moves while it fades.
  slot: {
    position: 'absolute',
    right: 0,
    top: 0,
  },
})
