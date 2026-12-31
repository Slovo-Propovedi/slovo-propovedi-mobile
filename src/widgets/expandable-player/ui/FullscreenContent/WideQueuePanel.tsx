import { type RefObject } from 'react'
import { StyleSheet, type ViewInstance } from 'react-native'
import Animated, { type SharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { useWideQueueSlideStyles } from '../../model/useWideQueueSlideStyles'
import { PlaylistInlineView } from './PlaylistInlineView'
import { type FullscreenHandlers } from './useFullscreenHandlers'

/**
 * Right-hand queue panel of the wide fullscreen player: slides in from the
 * right edge while the main content shifts left, both driven by the shared
 * queue morph progress. The mount gate mirrors the inline queue's pre-mount
 * semantics; on the narrow layout the queue renders inline in the main area.
 * @param root0 - Panel props.
 * @param root0.audio - Current sermon backing the queue pager.
 * @param root0.blurhash - Resolved artwork BlurHash for the bands.
 * @param root0.handlers - Fullscreen handlers (queue open state).
 * @param root0.insets - Safe-area insets of the player surface.
 * @param root0.insets.left - Left safe-area inset.
 * @param root0.insets.right - Right safe-area inset.
 * @param root0.insets.top - Top safe-area inset.
 * @param root0.isExpandedSettled - Whether the expand flight has settled.
 * @param root0.isMorphing - Whether the expand or queue morph is in flight.
 * @param root0.morphProgress - Queue morph progress (0 = closed, 1 = open).
 * @param root0.onAddToPlaylist - Opens the add-to-playlist modal.
 * @param root0.playlist - Queue playlist.
 * @param root0.scrollY - Live queue scroll offset.
 * @param root0.sheetContainerRef - Ref of the queue container node (web focus handoff).
 */
export const WideQueuePanel = ({
  audio,
  blurhash,
  handlers,
  insets,
  isExpandedSettled = false,
  isMorphing,
  morphProgress,
  onAddToPlaylist,
  playlist,
  scrollY,
  sheetContainerRef,
}: {
  audio: AudioPlayerData
  blurhash: null | string | undefined
  handlers: FullscreenHandlers
  insets: { left: number; right: number; top: number }
  isExpandedSettled?: boolean
  isMorphing: boolean
  morphProgress: SharedValue<number>
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  playlist: PlaylistData
  scrollY: SharedValue<number>
  sheetContainerRef?: RefObject<null | ViewInstance>
}) => {
  const { panelLeft, panelWidth, queuePanelStyle } = useWideQueueSlideStyles({
    isWide: true,
    morphProgress,
  })
  const isMounted = handlers.showPlaylist || isMorphing || isExpandedSettled

  if (!isMounted) return null

  return (
    <Animated.View
      aria-hidden={!handlers.showPlaylist}
      pointerEvents={handlers.showPlaylist && !isMorphing ? 'auto' : 'none'}
      style={[styles.panel, { left: panelLeft, opacity: 0, width: panelWidth }, queuePanelStyle]}
    >
      <PlaylistInlineView
        isWide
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
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  panel: {
    bottom: 0,
    position: 'absolute',
    top: 0,
  },
})
