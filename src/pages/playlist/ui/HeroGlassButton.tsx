import { type ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import { GlassPill } from 'shared/ui'
import { PressableButton } from 'shared/ui/pressable-button'
import { PLAY_PILL_HEIGHT } from './PlaylistHeroControls.styles'

/**
 * Round glass button used by the playlist hero controls: a thin pressable over
 * the shared `GlassPill` circle, so its glass fill, rim and shape stay the same
 * recipe as the top-bar islands, the tab bar and the mini player. It opts out of
 * the page's Android blur target with `blurTarget={null}` because this button
 * lives INSIDE the page's `BlurTargetView`: a native blur of its own ancestor
 * would recurse (the same documented reason the search field does it). The
 * header islands sit outside that target and therefore inherit it.
 * @param props - Pressable behavior, icon content and the active theme.
 * @param props.accessibilityLabel - Screen-reader name of the button.
 * @param props.children - Icon or spinner drawn above the glass.
 * @param props.disabled - Disables the press.
 * @param props.isLight - Active theme, selecting the shared glass fill and rim.
 * @param props.nextFocusDown - Native view id Down should focus, when wired to a list target.
 * @param props.onPress - Press handler.
 */
export const HeroGlassButton = ({
  accessibilityLabel,
  children,
  disabled,
  isLight,
  nextFocusDown,
  onPress,
}: {
  accessibilityLabel: string
  children: ReactNode
  disabled?: boolean
  isLight: boolean
  nextFocusDown?: number
  onPress?: () => void
}) => (
  <PressableButton
    onPress={onPress}
    disabled={disabled}
    style={styles.button}
    nextFocusDown={nextFocusDown}
    accessibilityLabel={accessibilityLabel}
  >
    <GlassPill shape='circle' isLight={isLight} blurTarget={null} style={styles.pill}>
      {children}
    </GlassPill>
  </PressableButton>
)

const styles = StyleSheet.create({
  button: {
    height: PLAY_PILL_HEIGHT,
    width: PLAY_PILL_HEIGHT,
  },
  pill: {
    flex: 1,
  },
})
