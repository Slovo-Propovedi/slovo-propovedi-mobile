import { type ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import { GlassSurface } from 'shared/ui'
import { PressableButton } from 'shared/ui/pressable-button'
import { RADIUSES } from 'shared/ui/theme'
import { PLAY_PILL_HEIGHT } from './PlaylistHeroControls.styles'

/**
 * Round glass button used by the playlist hero controls. It renders the same
 * shared `GlassSurface` as the top-bar islands, the tab bar and the mini player;
 * only its size differs. It opts out of the page's Android blur target with
 * `blurTarget={null}` because this button lives INSIDE the page's
 * `BlurTargetView`: a native blur of its own ancestor would recurse (the same
 * documented reason the search field does it). The header islands sit outside
 * that target and therefore inherit it.
 * @param props - Pressable behavior, icon content and the active theme.
 * @param props.accessibilityLabel - Screen-reader name of the button.
 * @param props.children - Icon or spinner drawn above the glass.
 * @param props.disabled - Disables the press.
 * @param props.isLight - Active theme, selecting the shared glass fill and rim.
 * @param props.onPress - Press handler.
 */
export const HeroGlassButton = ({
  accessibilityLabel,
  children,
  disabled,
  isLight,
  onPress,
}: {
  accessibilityLabel: string
  children: ReactNode
  disabled?: boolean
  isLight: boolean
  onPress?: () => void
}) => (
  <PressableButton
    onPress={onPress}
    disabled={disabled}
    style={styles.button}
    accessibilityLabel={accessibilityLabel}
  >
    <GlassSurface isLight={isLight} blurTarget={null} radius={RADIUSES.round} />
    {children}
  </PressableButton>
)

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    borderRadius: RADIUSES.round,
    height: PLAY_PILL_HEIGHT,
    justifyContent: 'center',
    overflow: 'hidden',
    width: PLAY_PILL_HEIGHT,
  },
})
