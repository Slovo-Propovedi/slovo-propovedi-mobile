import { type RefObject } from 'react'
import { StyleSheet, View, type ViewInstance, type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { useWideQueueSlideStyles } from '../../model/useWideQueueSlideStyles'
import { type createStyles } from '../ExpandablePlayer/styles'
import { PlayerMiddleArea } from './PlayerMiddleArea'
import { PlaylistInlineView } from './PlaylistInlineView'
import { type FullscreenHandlers } from './useFullscreenHandlers'

// Middle area of the fullscreen player: cover view and inline queue. The
// persistent cover, title and favorites own the artwork/text pixels across
// the queue morph; this area only swaps the interactive surfaces. On the wide
// layout the queue lives in the right-hand panel, so only the cover renders
// here and shifts left with the panel.
export const FullscreenMainArea = ({
  audio,
  blurhash,
  coverStyle,
  handlers,
  insets,
  isExpandedSettled = false,
  isMorphing,
  isWide,
  morphProgress,
  onAddToPlaylist,
  playlist,
  progress,
  scrollY,
  sheetContainerRef,
  showCover,
  styles,
}: {
  audio: AudioPlayerData
  blurhash: null | string | undefined
  coverStyle?: AnimatedStyle<ViewStyle>
  handlers: FullscreenHandlers
  insets: { left: number; right: number; top: number }
  isExpandedSettled?: boolean
  isMorphing: boolean
  isWide: boolean
  morphProgress: SharedValue<number>
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  playlist: PlaylistData
  /** Expand/collapse progress forwarded to the cover slot compensation. */
  progress: SharedValue<number>
  scrollY: SharedValue<number>
  /** Ref of the inline queue container node (web focus handoff). */
  sheetContainerRef?: RefObject<null | ViewInstance>
  showCover: boolean
  styles: ReturnType<typeof createStyles>
}) => {
  const { composition, contentShiftStyle } = useWideQueueSlideStyles({ isWide, morphProgress })
  const showList = !isWide && (handlers.showPlaylist || isMorphing || isExpandedSettled)
  const coverFrameStyle = isWide
    ? {
        bottom: 0,
        left: composition.offsetX,
        position: 'absolute' as const,
        top: 0,
        width: composition.width,
      }
    : StyleSheet.absoluteFill

  return (
    <View style={styles.spacer}>
      {showCover && (
        <Animated.View
          pointerEvents={isMorphing ? 'none' : 'auto'}
          style={[coverFrameStyle, contentShiftStyle]}
        >
          <PlayerMiddleArea
            audio={audio}
            styles={styles}
            insets={insets}
            isWide={isWide}
            progress={progress}
            artworkStyle={coverStyle}
            tapSeek={handlers.tapSeek}
            stopSeek={handlers.stopSeek}
            startSeek={handlers.startSeek}
            showDetails={handlers.showDetails}
            onTogglePlay={handlers.handleTogglePlay}
            onCloseDetails={() => handlers.setShowDetails(false)}
          />
        </Animated.View>
      )}
      {showList && (
        <View
          style={StyleSheet.absoluteFill}
          aria-hidden={!handlers.showPlaylist}
          pointerEvents={handlers.showPlaylist && !isMorphing ? 'auto' : 'none'}
        >
          <PlaylistInlineView
            audio={audio}
            insets={insets}
            scrollY={scrollY}
            blurhash={blurhash}
            playlist={playlist}
            isMorphing={isMorphing}
            morphProgress={morphProgress}
            isOpen={handlers.showPlaylist}
            onAddToPlaylist={onAddToPlaylist}
            sheetContainerRef={sheetContainerRef}
          />
        </View>
      )}
    </View>
  )
}
