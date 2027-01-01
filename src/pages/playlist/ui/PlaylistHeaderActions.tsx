import { useRouter } from 'expo-router'
import { type ReactNode, type RefObject } from 'react'
import { type ColorValue, StyleSheet, View, type ViewInstance } from 'react-native'
import { type DpadFocusTarget } from 'shared/lib/tv'
import { useNavigationGuard } from 'shared/routing'
import { PlaylistEditButton } from './PlaylistEditButton'
import { PlaylistHeaderMenuButton } from './PlaylistHeaderMenuButton'

/**
 * Header action row for the playlist screen: an optional edit button (local
 * user-owned playlists only), an optional extra trigger and the menu trigger.
 * The edit button navigates to the dedicated edit screen; the menu stays
 * focused on its dropdown.
 * @param props - Action row configuration.
 * @param props.accessibilityLabel - Screen-reader name of the menu trigger.
 * @param props.beforeMenu - Extra trigger rendered between the edit and menu buttons.
 * @param props.buttonRef - Ref to the menu wrapper view used as the dropdown anchor.
 * @param props.iconColor - Icon tint; defaults to the theme text color.
 * @param props.isEditable - Whether the playlist can be edited (shows the edit button).
 * @param props.menuButtonRef - TV: the menu trigger ref used for focus return.
 * @param props.menuDpadFocus - TV: sheet-chain focus routes of the menu trigger.
 * @param props.isMenuOpen - Whether the dropdown is currently open (fades the trigger).
 * @param props.onboardingTargetId - Optional onboarding target id for the menu trigger.
 * @param props.onOpenMenu - Opens the menu dropdown.
 * @param props.playlistId - Id of the playlist being edited.
 */
export const PlaylistHeaderActions = ({
  accessibilityLabel,
  beforeMenu,
  buttonRef,
  iconColor,
  isEditable,
  isMenuOpen = false,
  menuButtonRef,
  menuDpadFocus,
  onboardingTargetId,
  onOpenMenu,
  playlistId,
}: {
  accessibilityLabel: string
  beforeMenu?: ReactNode
  buttonRef: RefObject<null | ViewInstance>
  iconColor?: ColorValue
  isEditable: boolean
  isMenuOpen?: boolean
  menuButtonRef?: RefObject<null | ViewInstance>
  menuDpadFocus?: DpadFocusTarget
  onboardingTargetId?: string
  onOpenMenu: () => void
  playlistId: string
}) => {
  const router = useRouter()
  const runGuarded = useNavigationGuard()

  const handleEdit = () =>
    runGuarded(() => {
      router.push({ params: { playlist: playlistId }, pathname: '/listen/playlist-edit' })
    })

  return (
    <View style={styles.actions}>
      {isEditable ? <PlaylistEditButton onPress={handleEdit} iconColor={iconColor} /> : null}
      {beforeMenu}
      <PlaylistHeaderMenuButton
        isOpen={isMenuOpen}
        onPress={onOpenMenu}
        buttonRef={buttonRef}
        iconColor={iconColor}
        dpadFocus={menuDpadFocus}
        menuButtonRef={menuButtonRef}
        accessibilityLabel={accessibilityLabel}
        onboardingTargetId={onboardingTargetId}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  actions: { alignItems: 'center', flexDirection: 'row' },
})
