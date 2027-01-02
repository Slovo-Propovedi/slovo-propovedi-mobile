import { Entypo } from '@expo/vector-icons'
import { useCallback, useRef, useState } from 'react'
import { View, type ViewInstance } from 'react-native'
import { OnboardingTarget } from 'features/onboarding'
import { type TrackCacheVisualState } from 'entities/offline-cache'
import { useFavoriteSermon } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { type DpadFocusTarget } from 'shared/lib/tv'
import { SermonShareModal } from 'shared/ui'
import { type AnchorRect, measureAnchorRect, MenuTrigger } from 'shared/ui/menu'
import { type createStyles } from '../ExpandablePlayer/styles'
import { PlayerMenu } from '../PlayerMenu/PlayerMenu'
import { PLAYER_MENU_GLYPH_INSET } from './playerMenuGlyphInset'
import { PlayingSermonContextMenu } from './PlayingSermonContextMenu'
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
  const { isFavorite, toggleFavorite } = useFavoriteSermon(audio)
  const [isShareVisible, setShareVisible] = useState(false)
  const [menuAnchor, setMenuAnchor] = useState<AnchorRect | null>(null)
  const menuButtonRef = useRef<ViewInstance>(null)
  const measureMenuButton = useCallback(
    (onMeasured: (rect: AnchorRect) => void) => measureAnchorRect(menuButtonRef, onMeasured),
    [],
  )

  const handleOpenMenu = () => {
    snapshotMembership()
    // Open only once the trigger rect exists: without it the surface would
    // paint at its natural size for a frame instead of the button circle.
    measureMenuButton(rect => {
      setMenuAnchor(rect)
      setShowMenu(true)
    })
  }

  return (
    <View style={styles.menuContainer}>
      <OnboardingTarget id={onboardingTargetId}>
        <MenuTrigger
          isOpen={showMenu}
          dpadFocus={dpadFocus}
          onPress={handleOpenMenu}
          buttonRef={menuButtonRef}
          style={styles.menuButton}
          accessibilityLabel={MENU_LABEL}
          Icon={<Entypo style={styles.menuIcon} name='dots-three-horizontal' />}
        />
      </OnboardingTarget>
      <PlayerMenu
        visible={showMenu}
        isCached={isCached}
        anchor={menuAnchor}
        isFavorite={isFavorite}
        visualState={visualState}
        onToggleCache={onToggleCache}
        onShowDetails={onShowDetails}
        onToggleFavorite={toggleFavorite}
        onClose={() => setShowMenu(false)}
        onShare={() => setShareVisible(true)}
        onOpenSoundSettings={onOpenSoundSettings}
        onRequestRemoveFromPlaylist={requestRemove}
        anchorContentInset={PLAYER_MENU_GLYPH_INSET}
        canRemoveFromPlaylist={canRemoveFromPlaylist}
        onAddToPlaylist={onAddToPlaylist ? () => onAddToPlaylist(audio) : undefined}
      />
      <SermonShareModal
        sermon={audio}
        isVisible={isShareVisible}
        onClose={() => setShareVisible(false)}
      />
      <PlayingSermonContextMenu
        audio={audio}
        returnFocusRef={menuButtonRef}
        onAddToPlaylist={onAddToPlaylist}
        measureAnchor={measureMenuButton}
      />
      {confirmDialog}
      {dialog}
    </View>
  )
}
