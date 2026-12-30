import { useAtom } from '@reatom/npm-react'
import { StatusBar } from 'expo-status-bar'
import { Platform, StyleSheet } from 'react-native'
import Animated from 'react-native-reanimated'
import { resolveArtworkBlurhash } from '../../lib/resolveArtworkBlurhash'
import { showPlaylistAtom } from '../../model/showPlaylistAtom'
import { useFullscreenContentMount } from '../../model/useFullscreenContentMount'
import { useMorphTransition } from '../../model/useMorphTransition'
import { ExpandStagingContext } from '../FullscreenContent/expandStagingContext'
import { FullscreenContent } from '../FullscreenContent/FullscreenContent'
import { useFullscreenTvInitialFocus } from '../FullscreenContent/fullscreenTvFocusContext'
import { useExpandStagingValue } from '../FullscreenContent/useExpandStageStyles'
import { useFullscreenControlsFocusChain } from '../FullscreenContent/useFullscreenControlsFocusChain'
import { type ContainerViewProps } from './ContainerViewProps'
import { PersistentCover } from './PersistentCover'
import { PersistentFavorites } from './PersistentFavorites'
import { PersistentTitleBlock } from './PersistentTitleBlock'
import { PersistentTransport } from './PersistentTransport'
import { PlayerEdgeFadesLayer } from './PlayerEdgeFadesLayer'

/**
 * Layers of the transformed player container: edge fades, persistent cover,
 * persistent title, persistent transport and the pre-mounted fullscreen sheet.
 * Owns the shared fullscreen focus chain so the persistent transport and the
 * fullscreen controls resolve the same TV targets.
 * @param props - Player container props.
 */
export const ContainerLayers = (props: ContainerViewProps) => {
  const {
    audio,
    closeFullscreen,
    expanded,
    fullStyle,
    isExpandedSettled = false,
    onAddToPlaylist,
    playlist,
    progress,
    sheetVisibilityStyle,
    styles,
    tabBarHeight,
  } = props
  const isMounted = useFullscreenContentMount(expanded || playlist !== null)
  const blurhash = resolveArtworkBlurhash(audio, playlist)
  const { mode } = useFullscreenTvInitialFocus()
  const focusChain = useFullscreenControlsFocusChain(mode === 'tv')
  const [showPlaylist] = useAtom(showPlaylistAtom)
  const { isMorphing, progress: morphProgress } = useMorphTransition(showPlaylist)
  const isQueueSurface = (showPlaylist || isMorphing) && expanded
  const transportStaging = useExpandStagingValue(progress, expanded === isExpandedSettled)
  const favoritesStaging = useExpandStagingValue(progress, expanded && isExpandedSettled)
  // Pre-mounted fullscreen content must not hit-test on web while collapsed or
  // in flight: pointerEvents='none' on the wrapper is not enough there because
  // descendants with their own pointerEvents='auto' re-enable hits under it
  // (RNW polyfill). DOM `inert` blocks the whole subtree (native parity).
  const sheetInertProps =
    Platform.OS === 'web' && !(expanded && isExpandedSettled) ? { inert: true } : {}

  return (
    <>
      <PlayerEdgeFadesLayer progress={progress} />
      <PersistentCover
        audio={audio}
        blurhash={blurhash}
        progress={progress}
        tabBarHeight={tabBarHeight}
        morphProgress={morphProgress}
        isQueueSurface={isQueueSurface}
        backgroundColor={playlist?.cover?.primaryColor ?? undefined}
      />
      <PersistentTitleBlock
        audio={audio}
        playlist={playlist}
        progress={progress}
        accessible={expanded}
        tabBarHeight={tabBarHeight}
        morphProgress={morphProgress}
        isQueueSurface={isQueueSurface}
      />
      <ExpandStagingContext.Provider value={favoritesStaging}>
        <PersistentFavorites
          audio={audio}
          styles={styles}
          expanded={expanded}
          progress={progress}
          isMorphing={isMorphing}
          focusChain={focusChain}
          morphProgress={morphProgress}
          isQueueSurface={isQueueSurface}
          onAddToPlaylist={onAddToPlaylist}
          isExpandedSettled={isExpandedSettled === true}
        />
      </ExpandStagingContext.Provider>
      <ExpandStagingContext.Provider value={transportStaging}>
        <PersistentTransport
          expanded={expanded}
          progress={progress}
          focusChain={focusChain}
          tabBarHeight={tabBarHeight}
          morphProgress={morphProgress}
          isExpandedSettled={isExpandedSettled}
        />
      </ExpandStagingContext.Provider>
      {expanded && <StatusBar style='light' />}
      {isMounted && (
        <Animated.View
          {...sheetInertProps}
          pointerEvents={expanded ? 'box-none' : 'none'}
          style={[StyleSheet.absoluteFill, sheetVisibilityStyle]}
        >
          <FullscreenContent
            styles={styles}
            progress={progress}
            isExpanded={expanded}
            fullStyle={fullStyle}
            focusChain={focusChain}
            isMorphing={isMorphing}
            onClose={closeFullscreen}
            morphProgress={morphProgress}
            onAddToPlaylist={onAddToPlaylist}
            isExpandedSettled={isExpandedSettled}
          />
        </Animated.View>
      )}
    </>
  )
}
