import { useAtom } from '@reatom/npm-react'
import { View } from 'react-native'
import { useAddToPlaylistModal } from 'features/add-to-playlist'
import { useExpandPlayerTourAction } from '../../lib/useExpandPlayerTourAction'
import { showMenuAtom } from '../../model/showMenuAtom'
import { useArtworkPlaceholderPrewarm } from '../../model/useArtworkPlaceholderPrewarm'
import { useBackgroundRecovery } from '../../model/useBackgroundRecovery'
import { useContainerGeometryGuard } from '../../model/useContainerGeometryGuard'
import { useExpandAnimation } from '../../model/useExpandAnimation'
import { CollapsedMiniPlayer } from './CollapsedMiniPlayer'
import { ContainerView } from './ContainerView'
import { type ExpandablePlayerProps } from './ExpandablePlayerProps'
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
    backdropCrossfadeStyle,
    backdropStyle,
    barCollapsedTop,
    barExpandedTop,
    containerStyle,
    forceGeometryReapply,
    fullStyle,
    miniBarRestingStyle,
    miniBarStyle,
    miniStyle,
    progress,
    restingContainerStyle,
    screenHeight,
    screenWidth,
    settledExpanded,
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

  const { modal, openAddToPlaylist } = useAddToPlaylistModal()

  const { onLayout: guardedContainerLayout } = useContainerGeometryGuard({
    barCollapsedTop,
    barExpandedTop,
    barProgress: progress,
    onMismatch: forceGeometryReapply,
  })

  // Height is a geometry input (80dp guess until measured), never a mount gate.
  if (!audio) return null

  const overlayStyle = isPillTucked ? styles.recoveryOverlayTucked : undefined

  return (
    <View key={recoveryKey} style={[styles.recoveryOverlay, overlayStyle]}>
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
        miniStyle={miniStyle}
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
        currentTheme={currentTheme}
        tabBarHeight={tabBarHeight}
        containerStyle={containerStyle}
        onLayout={guardedContainerLayout}
        isExpandedSettled={settledExpanded}
        onAddToPlaylist={openAddToPlaylist}
        sheetVisibilityStyle={sheetVisibilityStyle}
        restingContainerStyle={restingContainerStyle}
        backdropCrossfadeStyle={backdropCrossfadeStyle}
      />
      {modal}
    </View>
  )
}
