import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useAction, useAtom, useCtx } from '@reatom/npm-react'
import { useRef, useState } from 'react'
import { type ViewInstance } from 'react-native'
import Animated from 'react-native-reanimated'
import { openPlayerSheetAction } from 'entities/player'
import { type AudioPlayerData } from 'entities/sermon'
import { useMergedRef } from 'shared/lib/hooks/useMergedRef'
import { type DpadFocusTarget } from 'shared/lib/tv'
import { SermonShareModal } from 'shared/ui'
import { IconButton } from 'shared/ui/icon-button'
import { AnchoredDropdown, type AnchorRect, useMenuTriggerFade } from 'shared/ui/menu'
import { resetQueuePagerToQueue } from '../../model/queuePagerState'
import { showDetailsAtom } from '../../model/showDetailsAtom'
import { showPlaylistAtom } from '../../model/showPlaylistAtom'
import { showSoundSettingsAtom } from '../../model/showSoundSettingsAtom'
import { useAudioCacheState } from '../FullscreenContent/useAudioCacheState'
import { usePlaylistRemoval } from '../FullscreenContent/usePlaylistRemoval'
import { PlayerMenu } from '../PlayerMenu/PlayerMenu'
import { MINI_PLAY_HIT_SLOP } from './miniStyles'
import { type createWideMiniStyles, MINI_WIDE_ICON_SIZE } from './miniWideStyles'

const MENU_LABEL = 'Меню плеера'

/**
 * ⋯ of the wide mini pill: measures itself, opens the anchored `PlayerMenu` portal, and routes
 * «Подробнее»/«Настройки звука» through expand-then-show (the sheet must be open first).
 * @param root0 - Anchor props.
 * @param root0.audio - Current sermon fed to the menu actions.
 * @param root0.dpadFocus - Native D-pad gate props of the trigger.
 * @param root0.styles - Wide-pill styles built for the active theme.
 */
export const MiniPlayerMenuAnchor = ({
  audio,
  dpadFocus,
  styles,
}: {
  audio: AudioPlayerData
  /** Native D-pad gate props of the trigger (focusable/nextFocus/ref). */
  dpadFocus?: DpadFocusTarget
  styles: ReturnType<typeof createWideMiniStyles>
}) => {
  const ctx = useCtx()
  const [isMenuOpen, setMenuOpen] = useState(false)
  const [isShareVisible, setShareVisible] = useState(false)
  const [anchor, setAnchor] = useState<AnchorRect | null>(null)
  const menuButtonRef = useRef<ViewInstance>(null)
  const { ref: focusRef, ...focusProps } = dpadFocus ?? {}
  const setMenuButtonRef = useMergedRef(menuButtonRef, focusRef ?? menuButtonRef)
  const openPlayerSheet = useAction(openPlayerSheetAction)
  const [, setShowDetails] = useAtom(showDetailsAtom)
  const [, setShowPlaylist] = useAtom(showPlaylistAtom)
  const [, setShowSoundSettings] = useAtom(showSoundSettingsAtom)
  const { handleToggleCache, isCached, visualState } = useAudioCacheState(audio.audioUrl)
  const { canRemoveFromPlaylist, confirmDialog, dialog, requestRemove, snapshotMembership } =
    usePlaylistRemoval(audio)

  const handleOpenMenu = () => {
    snapshotMembership()
    menuButtonRef.current?.measureInWindow((x, y, width, height) => {
      setAnchor({ height, width, x, y })
    })
    setMenuOpen(true)
  }

  const handleCloseMenu = () => setMenuOpen(false)

  const handleShowDetails = () => {
    void openPlayerSheet().then(() => {
      resetQueuePagerToQueue(ctx, false)
      setShowPlaylist(false)
      setShowDetails(true)
    })
  }

  const handleShowSoundSettings = () =>
    void openPlayerSheet().then(() => setShowSoundSettings(true))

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
          visualState={visualState}
          onClose={handleCloseMenu}
          onToggleCache={handleToggleCache}
          onShowDetails={handleShowDetails}
          onShare={() => setShareVisible(true)}
          onRequestRemoveFromPlaylist={requestRemove}
          onOpenSoundSettings={handleShowSoundSettings}
          canRemoveFromPlaylist={canRemoveFromPlaylist}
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
