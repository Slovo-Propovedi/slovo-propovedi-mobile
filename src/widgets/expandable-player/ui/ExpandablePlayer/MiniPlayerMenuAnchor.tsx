import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useRef, useState } from 'react'
import { type ViewInstance } from 'react-native'
import Animated from 'react-native-reanimated'
import { useFavoriteSermon } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { useMergedRef } from 'shared/lib/hooks/useMergedRef'
import { type DpadFocusTarget } from 'shared/lib/tv'
import { SermonShareModal } from 'shared/ui'
import { IconButton } from 'shared/ui/icon-button'
import { AnchoredDropdown, type AnchorRect, useMenuTriggerFade } from 'shared/ui/menu'
import { useAudioCacheState } from '../FullscreenContent/useAudioCacheState'
import { usePlaylistRemoval } from '../FullscreenContent/usePlaylistRemoval'
import { PlayerMenu } from '../PlayerMenu/PlayerMenu'
import { MINI_PLAY_HIT_SLOP } from './miniStyles'
import { type createWideMiniStyles, MINI_WIDE_ICON_SIZE } from './miniWideStyles'
import { useMiniPlayerMenuShowActions } from './useMiniPlayerMenuShowActions'

const MENU_LABEL = 'Меню плеера'

/**
 * ⋯ of the wide mini pill: measures itself, opens the anchored `PlayerMenu` portal, and routes
 * «Подробнее»/«Настройки звука» through expand-then-show (the sheet must be open first).
 * @param root0 - Anchor props.
 * @param root0.audio - Current sermon fed to the menu actions.
 * @param root0.dpadFocus - Native D-pad gate props of the trigger.
 * @param root0.onAddToPlaylist - Opens the add-to-playlist picker for the current sermon.
 * @param root0.styles - Wide-pill styles built for the active theme.
 */
export const MiniPlayerMenuAnchor = ({
  audio,
  dpadFocus,
  onAddToPlaylist,
  styles,
}: {
  audio: AudioPlayerData
  /** Native D-pad gate props of the trigger (focusable/nextFocus/ref). */
  dpadFocus?: DpadFocusTarget
  /** Opens the add-to-playlist picker for the current sermon. */
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  styles: ReturnType<typeof createWideMiniStyles>
}) => {
  const [isMenuOpen, setMenuOpen] = useState(false)
  const [isShareVisible, setShareVisible] = useState(false)
  const [anchor, setAnchor] = useState<AnchorRect | null>(null)
  const menuButtonRef = useRef<ViewInstance>(null)
  const { ref: focusRef, ...focusProps } = dpadFocus ?? {}
  const setMenuButtonRef = useMergedRef(menuButtonRef, focusRef ?? menuButtonRef)
  const { handleToggleCache, isCached, visualState } = useAudioCacheState(audio.audioUrl)
  const { canRemoveFromPlaylist, confirmDialog, dialog, requestRemove, snapshotMembership } =
    usePlaylistRemoval(audio)
  const { isFavorite, toggleFavorite } = useFavoriteSermon(audio)
  const { handleShowDetails, handleShowSoundSettings } = useMiniPlayerMenuShowActions()

  const handleOpenMenu = () => {
    snapshotMembership()
    menuButtonRef.current?.measureInWindow((x, y, width, height) => {
      setAnchor({ height, width, x, y })
    })
    setMenuOpen(true)
  }

  const handleCloseMenu = () => setMenuOpen(false)

  const fadeStyle = useMenuTriggerFade(isMenuOpen)

  return (
    <>
      <Animated.View style={fadeStyle}>
        <IconButton
          ref={setMenuButtonRef}
          {...focusProps}
          disablePressVisual
          onPress={handleOpenMenu}
          style={styles.iconButton}
          hitSlop={MINI_PLAY_HIT_SLOP}
          accessibilityLabel={MENU_LABEL}
          Icon={
            <MaterialCommunityIcons
              style={styles.icon}
              name='dots-horizontal'
              size={MINI_WIDE_ICON_SIZE}
            />
          }
        />
      </Animated.View>
      <AnchoredDropdown
        anchor={anchor}
        placement='above'
        visible={isMenuOpen}
        anchorRef={menuButtonRef}
        onClose={handleCloseMenu}
      >
        <PlayerMenu
          variant='anchored'
          isCached={isCached}
          isFavorite={isFavorite}
          visualState={visualState}
          onClose={handleCloseMenu}
          onToggleCache={handleToggleCache}
          onShowDetails={handleShowDetails}
          onToggleFavorite={toggleFavorite}
          onShare={() => setShareVisible(true)}
          onRequestRemoveFromPlaylist={requestRemove}
          onOpenSoundSettings={handleShowSoundSettings}
          canRemoveFromPlaylist={canRemoveFromPlaylist}
          onAddToPlaylist={onAddToPlaylist ? () => onAddToPlaylist(audio) : undefined}
        />
      </AnchoredDropdown>
      <SermonShareModal
        sermon={audio}
        isVisible={isShareVisible}
        onClose={() => setShareVisible(false)}
      />
      {confirmDialog}
      {dialog}
    </>
  )
}
