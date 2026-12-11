import { View } from 'react-native'
import { OnboardingTarget } from 'features/onboarding'
import { type TrackCacheVisualState } from 'entities/offline-cache'
import { PlayerRepeatToggle, SermonPlayerControls } from 'entities/player'
import { type AudioPlayerData } from 'entities/sermon'
import { COLORS, PLAYER_ICON_ALPHA, withAlpha } from 'shared/ui/theme'
import { type createStyles } from '../ExpandablePlayer/styles'
import { playerLateralGutterEdge } from './playerLateralGutter'
import { PlayerMenuAnchor } from './PlayerMenuAnchor'

/**
 * Transport row of the fullscreen player: repeat, the prev/play/next trio and
 * the song-menu anchor. The repeat toggle and the ⋮ sit in symmetric flexible
 * side slots, so the centred trio never shifts off the row's centre; the row is
 * inset by one lateral gutter on top of the section gutter, doubling the
 * distance from the screen edge to the outer controls.
 * @param root0 - Row props.
 * @param root0.audio - Current sermon for the menu anchor.
 * @param root0.insets - Applied lateral safe-area insets.
 * @param root0.insets.left - Left safe-area inset.
 * @param root0.insets.right - Right safe-area inset.
 * @param root0.isCached - Whether the current sermon is available offline.
 * @param root0.onOpenSoundSettings - Opens the sound settings sheet.
 * @param root0.onShowDetails - Opens the details overlay.
 * @param root0.onToggleCache - Downloads/removes the current sermon.
 * @param root0.setShowMenu - Toggles the song menu popover.
 * @param root0.showMenu - Whether the song menu popover is open.
 * @param root0.startSeek - Starts the long-press seek.
 * @param root0.stopSeek - Ends the long-press seek.
 * @param root0.styles - Fullscreen player styles.
 * @param root0.visualState - Visual state of the current track cache.
 */
export const PlayerControlsRow = ({
  audio,
  insets,
  isCached,
  onOpenSoundSettings,
  onShowDetails,
  onToggleCache,
  setShowMenu,
  showMenu,
  startSeek,
  stopSeek,
  styles,
  visualState,
}: {
  audio: AudioPlayerData
  insets: { left: number; right: number }
  isCached: boolean
  onOpenSoundSettings: () => void
  onShowDetails: () => void
  onToggleCache: () => void
  setShowMenu: (show: boolean) => void
  showMenu: boolean
  startSeek: (direction: 'backward' | 'forward') => void
  stopSeek: () => void
  styles: ReturnType<typeof createStyles>
  visualState: TrackCacheVisualState
}) => (
  <View
    style={[
      styles.controlsRow,
      {
        paddingLeft: playerLateralGutterEdge(insets.left),
        paddingRight: playerLateralGutterEdge(insets.right),
      },
    ]}
  >
    <View style={styles.controlsSideSlot}>
      <OnboardingTarget id='player-fullscreen.repeat'>
        <PlayerRepeatToggle
          style={styles.sideControl}
          inactiveColor={withAlpha(COLORS.white, PLAYER_ICON_ALPHA)}
        />
      </OnboardingTarget>
    </View>
    <OnboardingTarget id='player-fullscreen.controls'>
      <SermonPlayerControls
        variant='fullscreen'
        onPressOutSeek={stopSeek}
        onLongPressSeek={startSeek}
      />
    </OnboardingTarget>
    <View style={[styles.controlsSideSlot, styles.controlsSideSlotRight]}>
      <PlayerMenuAnchor
        audio={audio}
        styles={styles}
        isCached={isCached}
        showMenu={showMenu}
        visualState={visualState}
        setShowMenu={setShowMenu}
        onShowDetails={onShowDetails}
        onToggleCache={onToggleCache}
        onOpenSoundSettings={onOpenSoundSettings}
        onboardingTargetId='player-fullscreen.menu'
      />
    </View>
  </View>
)
