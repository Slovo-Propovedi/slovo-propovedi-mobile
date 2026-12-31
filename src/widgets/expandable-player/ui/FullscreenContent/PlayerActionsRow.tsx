import Animated from 'react-native-reanimated'
import { OnboardingTarget } from 'features/onboarding'
import { PlayerRepeatToggle } from 'entities/player'
import { PLAYER_ACTIONS_ATTRIBUTE, useDomMarkerRef } from 'shared/lib/tab-cycle'
import { playerTransportRow, playerTransportSlot } from 'shared/ui/layout'
import { COLORS, INDENTS, PLAYER_ICON_ALPHA, withAlpha } from 'shared/ui/theme'
import { useExpandFocusInert } from './expandStagingContext'
import { type PlayerActionsRowProps } from './PlayerActionsRow.types'
import { PlayerMenuAnchor } from './PlayerMenuAnchor'
import { PlayerPlaylistToggle } from './PlayerPlaylistToggle'
import { useActionsRowStageStyles } from './useActionsRowStageStyles'

/**
 * Second controls row (repeat / playlist / ⋮-menu), laid out in the very same
 * transport slots as the trio above: repeat under prev, playlist under play,
 * menu under next. The section owns the single lateral gutter, so the row adds
 * no padding of its own and both rows share one content box. In list mode the
 * playlist button acts as back-to-cover.
 * @param root0 - Row props.
 * @param root0.actionFocus - Native focus targets of the three actions.
 * @param root0.actionFocus.menu - Focus target of the menu anchor.
 * @param root0.actionFocus.playlist - Focus target of the playlist toggle.
 * @param root0.actionFocus.repeat - Focus target of the repeat toggle.
 * @param root0.audio - Current sermon for the menu anchor.
 * @param root0.canOpenPlaylist - Whether the current context is a real playlist.
 * @param root0.isCached - Whether the current sermon is available offline.
 * @param root0.isPlaylistOpen - Whether the inline queue is open.
 * @param root0.isWideCluster - Whether the row sits in the wide right-pinned cluster.
 * @param root0.onAddToPlaylist - Opens the add-to-playlist modal for the playing sermon.
 * @param root0.onOpenPlaylist - Opens the queue, or closes it in list mode.
 * @param root0.onOpenSoundSettings - Opens the sound settings sheet.
 * @param root0.onShowDetails - Opens the details overlay.
 * @param root0.onToggleCache - Downloads/removes the current sermon.
 * @param root0.playlistCoverColor - Cover palette primary color for the highlight.
 * @param root0.playlistToggleRef - Web focus ref of the playlist toggle.
 * @param root0.setShowMenu - Toggles the song menu popover.
 * @param root0.showMenu - Whether the song menu popover is open.
 * @param root0.styles - Fullscreen player styles.
 * @param root0.visualState - Visual state of the current track cache.
 */
export const PlayerActionsRow = ({
  actionFocus,
  audio,
  canOpenPlaylist,
  isCached,
  isPlaylistOpen = false,
  isWideCluster = false,
  onAddToPlaylist,
  onOpenPlaylist,
  onOpenSoundSettings,
  onShowDetails,
  onToggleCache,
  playlistCoverColor,
  playlistToggleRef,
  setShowMenu,
  showMenu,
  styles,
  visualState,
}: PlayerActionsRowProps) => {
  const { menuStyle, queueStyle, repeatStyle } = useActionsRowStageStyles()
  const inertProps = useExpandFocusInert()
  const actionsMarkerRef = useDomMarkerRef(PLAYER_ACTIONS_ATTRIBUTE)
  const slotMargin = isWideCluster ? INDENTS.high : undefined

  return (
    <Animated.View ref={actionsMarkerRef} {...inertProps} style={playerTransportRow}>
      <Animated.View style={[playerTransportSlot('side', slotMargin), repeatStyle]}>
        <OnboardingTarget id='player-fullscreen.repeat'>
          <PlayerRepeatToggle
            showActiveCircle
            style={styles.sideControl}
            dpadFocus={actionFocus?.repeat}
            inactiveColor={withAlpha(COLORS.white, PLAYER_ICON_ALPHA)}
          />
        </OnboardingTarget>
      </Animated.View>
      <Animated.View style={[playerTransportSlot('center', slotMargin), queueStyle]}>
        <PlayerPlaylistToggle
          styles={styles}
          isPlaylistOpen={isPlaylistOpen}
          onOpenPlaylist={onOpenPlaylist}
          dpadFocus={actionFocus?.playlist}
          canOpenPlaylist={canOpenPlaylist}
          playlistToggleRef={playlistToggleRef}
          playlistCoverColor={playlistCoverColor}
        />
      </Animated.View>
      <Animated.View style={[playerTransportSlot('side', slotMargin), menuStyle]}>
        <PlayerMenuAnchor
          audio={audio}
          styles={styles}
          isCached={isCached}
          showMenu={showMenu}
          setShowMenu={setShowMenu}
          visualState={visualState}
          dpadFocus={actionFocus?.menu}
          onShowDetails={onShowDetails}
          onToggleCache={onToggleCache}
          onAddToPlaylist={onAddToPlaylist}
          onOpenSoundSettings={onOpenSoundSettings}
          onboardingTargetId='player-fullscreen.menu'
        />
      </Animated.View>
    </Animated.View>
  )
}
