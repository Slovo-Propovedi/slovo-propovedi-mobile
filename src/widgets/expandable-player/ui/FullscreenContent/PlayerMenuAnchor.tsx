import { Entypo } from '@expo/vector-icons'
import { useState } from 'react'
import { View } from 'react-native'
import { OnboardingTarget } from 'features/onboarding'
import { type TrackCacheVisualState } from 'entities/offline-cache'
import { type AudioPlayerData } from 'entities/sermon'
import { SermonShareModal } from 'shared/ui'
import { IconButton } from 'shared/ui/icon-button'
import { PlayerControlChip } from 'shared/ui/player-control-chip/PlayerControlChip'
import { type createStyles } from '../ExpandablePlayer/styles'
import { PlayerMenu } from '../PlayerMenu/PlayerMenu'
import { usePlaylistRemoval } from './usePlaylistRemoval'

const MENU_LABEL = 'Меню плеера'

// The ⋮ anchor of the player menu in the actions row (next to repeat and the
// playlist toggle), with the popover menu mounted right under the trigger.
// Dialogs live here too, so they outlive the menu unmount.
export const PlayerMenuAnchor = ({
  audio,
  isCached,
  onboardingTargetId,
  onOpenSoundSettings,
  onShowDetails,
  onToggleCache,
  setShowMenu,
  showMenu,
  styles,
  visualState,
}: {
  audio: AudioPlayerData
  isCached?: boolean
  onboardingTargetId?: string
  onOpenSoundSettings: () => void
  onShowDetails: () => void
  onToggleCache: () => void
  setShowMenu: (show: boolean) => void
  showMenu: boolean
  styles: ReturnType<typeof createStyles>
  visualState: TrackCacheVisualState
}) => {
  const { canRemoveFromPlaylist, confirmDialog, dialog, requestRemove, snapshotMembership } =
    usePlaylistRemoval(audio)
  const [isShareVisible, setShareVisible] = useState(false)

  const handleOpenMenu = () => {
    snapshotMembership()
    setShowMenu(true)
  }

  const handleShare = () => setShareVisible(true)

  return (
    <View style={styles.menuContainer}>
      <OnboardingTarget id={onboardingTargetId}>
        <IconButton
          onPress={handleOpenMenu}
          style={styles.menuButton}
          accessibilityLabel={MENU_LABEL}
          Icon={
            <PlayerControlChip visible={showMenu}>
              <Entypo style={styles.menuIcon} name='dots-three-horizontal' />
            </PlayerControlChip>
          }
        />
      </OnboardingTarget>
      {showMenu && (
        <PlayerMenu
          isCached={isCached}
          onShare={handleShare}
          visualState={visualState}
          onToggleCache={onToggleCache}
          onShowDetails={onShowDetails}
          onClose={() => setShowMenu(false)}
          onOpenSoundSettings={onOpenSoundSettings}
          onRequestRemoveFromPlaylist={requestRemove}
          canRemoveFromPlaylist={canRemoveFromPlaylist}
        />
      )}
      <SermonShareModal
        sermon={audio}
        isVisible={isShareVisible}
        onClose={() => setShareVisible(false)}
      />
      {confirmDialog}
      {dialog}
    </View>
  )
}
