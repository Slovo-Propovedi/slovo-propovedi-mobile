import { Entypo } from '@expo/vector-icons'
import { useCallback, useRef, useState } from 'react'
import { View, type ViewInstance } from 'react-native'
import Animated from 'react-native-reanimated'
import { OnboardingTarget } from 'features/onboarding'
import { type TrackCacheVisualState } from 'entities/offline-cache'
import { type AudioPlayerData } from 'entities/sermon'
import { TracksListItemContextMenu } from 'entities/track-list'
import { useMergedRef } from 'shared/lib/hooks/useMergedRef'
import { type DpadFocusTarget } from 'shared/lib/tv'
import { SermonShareModal } from 'shared/ui'
import { IconButton } from 'shared/ui/icon-button'
import { type AnchorRect, useMenuTriggerFade } from 'shared/ui/menu'
import { PlayerControlChip } from 'shared/ui/player-control-chip/PlayerControlChip'
import { type createStyles } from '../ExpandablePlayer/styles'
import { PlayerMenu } from '../PlayerMenu/PlayerMenu'
import { usePlayingSermonContextMenu } from './usePlayingSermonContextMenu'
import { usePlaylistRemoval } from './usePlaylistRemoval'

const MENU_LABEL = 'Меню плеера'

// The ⋮ anchor of the player menu in the actions row; dialogs live here to outlive the menu.
export const PlayerMenuAnchor = ({
  audio,
  dpadFocus,
  isCached,
  onAddToPlaylist,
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
  /** Native D-pad focus target of the anchor (strict controls chain). */
  dpadFocus?: DpadFocusTarget
  isCached?: boolean
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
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
  const [menuAnchor, setMenuAnchor] = useState<AnchorRect | null>(null)
  const menuButtonRef = useRef<ViewInstance>(null)
  const { ref: focusRef, ...focusProps } = dpadFocus ?? {}
  const setMenuButtonRef = useMergedRef(menuButtonRef, focusRef ?? menuButtonRef)
  const measureMenuButton = useCallback((onMeasured: (rect: AnchorRect) => void) => {
    menuButtonRef.current?.measureInWindow((x, y, width, height) =>
      onMeasured({ height, width, x, y }),
    )
  }, [])
  const playingSermonMenu = usePlayingSermonContextMenu({
    audio,
    measureAnchor: measureMenuButton,
    onAddToPlaylist,
  })

  const handleOpenMenu = () => {
    snapshotMembership()
    measureMenuButton(setMenuAnchor)
    setShowMenu(true)
  }

  const fadeStyle = useMenuTriggerFade(showMenu)

  return (
    <View style={styles.menuContainer}>
      <OnboardingTarget id={onboardingTargetId}>
        <Animated.View style={fadeStyle}>
          <IconButton
            ref={setMenuButtonRef}
            {...focusProps}
            onPress={handleOpenMenu}
            style={styles.menuButton}
            accessibilityLabel={MENU_LABEL}
            Icon={
              <PlayerControlChip visible={showMenu}>
                <Entypo style={styles.menuIcon} name='dots-three-horizontal' />
              </PlayerControlChip>
            }
          />
        </Animated.View>
      </OnboardingTarget>
      <PlayerMenu
        visible={showMenu}
        isCached={isCached}
        anchor={menuAnchor}
        visualState={visualState}
        onToggleCache={onToggleCache}
        onShowDetails={onShowDetails}
        onClose={() => setShowMenu(false)}
        onShare={() => setShareVisible(true)}
        onOpenSoundSettings={onOpenSoundSettings}
        onRequestRemoveFromPlaylist={requestRemove}
        canRemoveFromPlaylist={canRemoveFromPlaylist}
      />
      <SermonShareModal
        sermon={audio}
        isVisible={isShareVisible}
        onClose={() => setShareVisible(false)}
      />
      <TracksListItemContextMenu
        shareSermon={audio}
        returnFocusRef={menuButtonRef}
        anchor={playingSermonMenu.anchor}
        onClose={playingSermonMenu.closeMenu}
        isMenuOpen={playingSermonMenu.isMenuOpen}
        menuActions={playingSermonMenu.menuActions}
        isCached={playingSermonMenu.cacheState.isCached}
        onToggleCache={playingSermonMenu.handleToggleCache}
        visualState={playingSermonMenu.cacheState.visualState}
        isCacheDisabled={playingSermonMenu.cacheState.isCacheDisabled}
        isSermonCachingEnabled={playingSermonMenu.cacheState.isSermonCachingEnabled}
      />
      {confirmDialog}
      {dialog}
    </View>
  )
}
