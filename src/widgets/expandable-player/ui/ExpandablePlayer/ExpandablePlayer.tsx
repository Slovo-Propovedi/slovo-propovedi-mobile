import { useAtom } from '@reatom/npm-react'
import { useAddToPlaylistModal } from 'features/add-to-playlist'
import { useExpandPlayerTourAction } from '../../lib/useExpandPlayerTourAction'
import { showMenuAtom } from '../../model/showMenuAtom'
import { useArtworkPlaceholderPrewarm } from '../../model/useArtworkPlaceholderPrewarm'
import { useBackgroundRecovery } from '../../model/useBackgroundRecovery'
import { useExpandAnimation } from '../../model/useExpandAnimation'
import { useGeometryReapplyOnThemeFlip } from '../../model/useGeometryReapplyOnThemeFlip'
import { CollapsedMiniPlayer } from './CollapsedMiniPlayer'
import { ContainerView } from './ContainerView'
import { type ExpandablePlayerProps } from './ExpandablePlayerProps'
import { ExpandFlightScope } from './ExpandFlightScope'
import { PlayerBackdrop } from './PlayerBackdrop'
import { createStyles } from './styles'
import { useExpandablePlayerGesture } from './useExpandablePlayerGesture'
import { useExpandablePlayerState } from './useExpandablePlayerState'

export const ExpandablePlayer = ({ style }: ExpandablePlayerProps) => {
  const {
    audio,
    currentTheme,
    expanded,
    isBarCollapsed,
    isBuffering,
    isLight,
    isPillTucked,
    playing,
    playlist,
    tabBarHeight,
    togglePlay,
  } = useExpandablePlayerState()

  const [showMenu] = useAtom(showMenuAtom)
  const styles = createStyles(currentTheme)

  const {
    backdropStyle,
    containerStyle,
    flightGeometry,
    flightGlassStyle,
    forceGeometryReapply,
    fullScreenHeight,
    fullStyle,
    miniBarRestingStyle,
    miniBarStyle,
    progress,
    restingGlassStyle,
    restingTransformStyle,
    screenHeight,
    screenWidth,
    settledExpanded,
    settledExpandedSv,
    sheetVisibilityStyle,
  } = useExpandAnimation(expanded, tabBarHeight)

  const gesture = useExpandablePlayerGesture({
    disabled: showMenu,
    expanded,
    progress,
    screenHeight,
    tabBarHeight,
  })

  useExpandPlayerTourAction({ expand: gesture.handleMiniTap, hasAudio: audio !== null })
  useArtworkPlaceholderPrewarm(audio, playlist)

  const recoveryKey = useBackgroundRecovery()
  // Event-driven heal ticks: theme flip (glass key remount) + scope attach tick.
  useGeometryReapplyOnThemeFlip(isLight, forceGeometryReapply)

  const { modal, openAddToPlaylist } = useAddToPlaylistModal()

  if (!audio) return null // height is geometry input (80dp guess), never a mount gate

  return (
    <ExpandFlightScope
      key={recoveryKey}
      geometry={flightGeometry}
      onAttach={forceGeometryReapply}
      style={[styles.recoveryOverlay, isPillTucked ? styles.recoveryOverlayTucked : undefined]}
    >
      <PlayerBackdrop
        style={styles.backdrop}
        screenWidth={screenWidth}
        screenHeight={screenHeight}
        backdropStyle={backdropStyle}
      />
      <CollapsedMiniPlayer
        audio={audio}
        playing={playing}
        isLight={isLight}
        playlist={playlist}
        progress={progress}
        isExpanded={expanded}
        onPlayPause={togglePlay}
        miniPan={gesture.miniPan}
        isBuffering={isBuffering}
        miniBarStyle={miniBarStyle}
        currentTheme={currentTheme}
        tabBarHeight={tabBarHeight}
        barCollapsed={isBarCollapsed}
        onPress={gesture.handleMiniTap}
        miniBarRestingStyle={miniBarRestingStyle}
      />
      <ContainerView
        {...gesture.containerProps}
        audio={audio}
        style={style}
        styles={styles}
        expanded={expanded}
        playlist={playlist}
        progress={progress}
        fullStyle={fullStyle}
        screenWidth={screenWidth}
        currentTheme={currentTheme}
        tabBarHeight={tabBarHeight}
        containerStyle={containerStyle}
        flightGlassStyle={flightGlassStyle}
        fullScreenHeight={fullScreenHeight}
        isExpandedSettled={settledExpanded}
        onAddToPlaylist={openAddToPlaylist}
        restingGlassStyle={restingGlassStyle}
        settledExpandedSv={settledExpandedSv}
        sheetVisibilityStyle={sheetVisibilityStyle}
        restingTransformStyle={restingTransformStyle}
      />
      {modal}
    </ExpandFlightScope>
  )
}
