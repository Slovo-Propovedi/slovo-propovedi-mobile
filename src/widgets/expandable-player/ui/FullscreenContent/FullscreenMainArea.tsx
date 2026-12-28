import { type RefObject } from 'react'
import { StyleSheet, View, type ViewInstance, type ViewStyle } from 'react-native'
import { type AnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { type createStyles } from '../ExpandablePlayer/styles'
import { PlayerMiddleArea } from './PlayerMiddleArea'
import { PlaylistInlineView } from './PlaylistInlineView'
import { type FullscreenHandlers } from './useFullscreenHandlers'

// Middle area of the fullscreen player: cover view and inline queue. The
// persistent cover, title and favorites own the artwork/text pixels across
// the queue morph; this area only swaps the interactive surfaces.
export const FullscreenMainArea = ({
  audio,
  blurhash,
  coverStyle,
  handlers,
  insets,
  isExpandedSettled = false,
  isMorphing,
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
  const showList = handlers.showPlaylist || isMorphing || isExpandedSettled

  return (
    <View style={styles.spacer}>
      {showCover && (
        <View style={StyleSheet.absoluteFill} pointerEvents={isMorphing ? 'none' : 'auto'}>
          <PlayerMiddleArea
            audio={audio}
            styles={styles}
            insets={insets}
            progress={progress}
            artworkStyle={coverStyle}
            tapSeek={handlers.tapSeek}
            stopSeek={handlers.stopSeek}
            startSeek={handlers.startSeek}
            showDetails={handlers.showDetails}
            onTogglePlay={handlers.handleTogglePlay}
            onCloseDetails={() => handlers.setShowDetails(false)}
          />
        </View>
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
