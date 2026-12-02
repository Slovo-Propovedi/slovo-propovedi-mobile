import { type ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import { GlassSurface } from 'shared/ui'
import { PressableButton } from 'shared/ui/pressable-button'
import { RADIUSES } from 'shared/ui/theme'

const BUTTON_SIZE = 50

/**
 * Round glass button used by the playlist hero controls. It opts out of the
 * page's Android blur target with `blurTarget={null}`: a native blur of the page
 * target would read the palette layer behind this button and recurse (the same
 * reason the search field draws `GlassSurface blurTarget={null}`).
 * @param props - Pressable behavior, icon content and the active theme.
 * @param props.accessibilityLabel - Screen-reader name of the button.
 * @param props.children - Icon or spinner drawn above the glass.
 * @param props.disabled - Disables the press.
 * @param props.isLight - Active theme, selecting the glass fill and rim.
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
    height: BUTTON_SIZE,
    justifyContent: 'center',
    overflow: 'hidden',
    width: BUTTON_SIZE,
  },
})
