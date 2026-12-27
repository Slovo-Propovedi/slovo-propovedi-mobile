import { useAtom } from '@reatom/npm-react'
import { useAddToPlaylistModal } from 'features/add-to-playlist'
import { useExpandPlayerTourAction } from '../../lib/useExpandPlayerTourAction'
import { showMenuAtom } from '../../model/showMenuAtom'
import { useArtworkPlaceholderPrewarm } from '../../model/useArtworkPlaceholderPrewarm'
import { useBackgroundRecovery } from '../../model/useBackgroundRecovery'
import { useExpandAnimation } from '../../model/useExpandAnimation'
import { useGeometryReapplyOnThemeFlip } from '../../model/useGeometryReapplyOnThemeFlip'
import { type ExpandablePlayerProps } from './ExpandablePlayerProps'
import { ExpandablePlayerStage } from './ExpandablePlayerStage'
import { ExpandFlightScope } from './ExpandFlightScope'
import { createStyles } from './styles'
import { useExpandablePlayerGesture } from './useExpandablePlayerGesture'
import { useExpandablePlayerState } from './useExpandablePlayerState'

export const ExpandablePlayer = ({ style }: ExpandablePlayerProps) => {
  const state = useExpandablePlayerState()
  const [showMenu] = useAtom(showMenuAtom)
  const styles = createStyles(state.currentTheme)
  const animation = useExpandAnimation(state.expanded, state.tabBarHeight)
  const gesture = useExpandablePlayerGesture({
    disabled: showMenu,
    expanded: state.expanded,
    progress: animation.progress,
    screenHeight: animation.screenHeight,
    tabBarHeight: state.tabBarHeight,
  })

  useExpandPlayerTourAction({ expand: gesture.handleMiniTap, hasAudio: state.audio !== null })
  useArtworkPlaceholderPrewarm(state.audio, state.playlist)

  const recoveryKey = useBackgroundRecovery()
  // Event-driven heal ticks: theme flip (glass key remount) + scope attach tick.
  useGeometryReapplyOnThemeFlip(state.isLight, animation.forceGeometryReapply)

  const { modal, openAddToPlaylist } = useAddToPlaylistModal()

  if (!state.audio) return null // height is geometry input (80dp guess), never a mount gate

  return (
    <ExpandFlightScope
      key={recoveryKey}
      geometry={animation.flightGeometry}
      onAttach={animation.forceGeometryReapply}
      style={[
        styles.recoveryOverlay,
        state.isPillTucked ? styles.recoveryOverlayTucked : undefined,
      ]}
    >
      <ExpandablePlayerStage
        state={state}
        style={style}
        styles={styles}
        gesture={gesture}
        animation={animation}
        onAddToPlaylist={openAddToPlaylist}
      />
      {modal}
    </ExpandFlightScope>
  )
}
