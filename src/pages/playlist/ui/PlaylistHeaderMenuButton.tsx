import { MaterialCommunityIcons } from '@expo/vector-icons'
import { type RefObject } from 'react'
import { type ColorValue, View, type ViewInstance } from 'react-native'
import { OnboardingTarget } from 'features/onboarding'
import { PLAYLIST_DOTS_ICON_SIZE } from 'entities/track-list'
import { useMergedRef } from 'shared/lib/hooks/useMergedRef'
import { type DpadFocusTarget } from 'shared/lib/tv'
import { IconButton } from 'shared/ui/icon-button'
import { resolveColor, useTheme } from 'shared/ui/theme'
import { headerMenuButtonStyles } from './styles'

/**
 * The header menu trigger: a dots icon button anchored to its wrapper view. Its
 * glyph and box match the queue rows' menu button, and its tint follows the same
 * themed token, so it stays legible on the page and on the player backdrop.
 * @param props - Trigger configuration.
 * @param props.accessibilityLabel - Screen-reader name of the button.
 * @param props.buttonRef - Ref to the wrapper view used as the dropdown anchor.
 * @param props.dpadFocus - TV: sheet-chain focus routes and registration ref.
 * @param props.iconColor - Icon tint; defaults to the themed row-menu token.
 * @param props.menuButtonRef - TV: the actual button view for focus return.
 * @param props.onPress - Opens the menu.
 * @param props.onboardingTargetId - Optional onboarding target id for the trigger.
 */
export const PlaylistHeaderMenuButton = ({
  accessibilityLabel,
  buttonRef,
  dpadFocus,
  iconColor,
  menuButtonRef,
  onboardingTargetId,
  onPress,
}: {
  accessibilityLabel: string
  buttonRef: RefObject<null | ViewInstance>
  dpadFocus?: DpadFocusTarget
  iconColor?: ColorValue
  menuButtonRef?: RefObject<null | ViewInstance>
  onboardingTargetId?: string
  onPress: () => void
}) => {
  const { currentTheme } = useTheme()
  const { ref: focusRef, ...focusProps } = dpadFocus ?? {}
  const setMenuButtonRef = useMergedRef<ViewInstance>(menuButtonRef ?? null, focusRef ?? null)

  return (
    <OnboardingTarget id={onboardingTargetId}>
      <View ref={buttonRef} collapsable={false}>
        <IconButton
          {...focusProps}
          onPress={onPress}
          ref={setMenuButtonRef}
          accessibilityLabel={accessibilityLabel}
          style={headerMenuButtonStyles.menuTrigger}
          accessibilityHint='Нажмите чтобы открыть меню'
          Icon={
            <MaterialCommunityIcons
              name='dots-horizontal'
              size={PLAYLIST_DOTS_ICON_SIZE}
              color={resolveColor(iconColor, currentTheme.textMuted)}
            />
          }
        />
      </View>
    </OnboardingTarget>
  )
}
