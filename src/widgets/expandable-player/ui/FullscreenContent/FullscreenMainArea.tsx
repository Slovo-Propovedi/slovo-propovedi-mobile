import { type RefObject, useMemo, useRef } from 'react'
import { StyleSheet, View, type ViewInstance, type ViewStyle } from 'react-native'
import { type AnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { useMorphSlots } from '../../model/useMorphSlots'
import { usePlayerWindowSize } from '../../model/usePlayerWindowSize'
import { type createStyles } from '../ExpandablePlayer/styles'
import { MorphArtworkLayer } from './MorphArtworkLayer'
import { getMorphFallbackSlots } from './morphFallbackSlots'
import { PlayerMiddleArea } from './PlayerMiddleArea'
import { PlaylistInlineView } from './PlaylistInlineView'
import { compactCoverSlot } from './PlaylistInlineView.styles'
import { type FullscreenHandlers } from './useFullscreenHandlers'
import { useFullscreenMorphArea } from './useFullscreenMorphArea'

// Middle area of the fullscreen player: cover view and inline queue; the shared
// artwork layer bridges the queue morph. The persistent cover owns the cover rest/flight.
export const FullscreenMainArea = ({
  audio,
  blurhash,
  coverStyle,
  handlers,
  insets,
  isMorphing,
  morphProgress,
  onAddToPlaylist,
  playlist,
  progress,
  scrollY,
  sheetContainerRef,
  showCover,
  styles,
  travelY,
}: {
  audio: AudioPlayerData
  blurhash: null | string | undefined
  coverStyle?: AnimatedStyle<ViewStyle>
  handlers: FullscreenHandlers
  insets: { left: number; right: number; top: number }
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
  travelY: SharedValue<number>
}) => {
  const isSettledLayoutRef = useRef(false)
  const slots = useMorphSlots(travelY, isSettledLayoutRef)
  const { area, handleLayout } = useFullscreenMorphArea(
    isSettledLayoutRef,
    slots.containerProps.onLayout,
  )
  const { fontScale } = usePlayerWindowSize()
  const fallback = useMemo(
    () => getMorphFallbackSlots(area, insets, fontScale),
    [area, fontScale, insets],
  )
  const showList = handlers.showPlaylist || isMorphing
  // Anchor the static frame on the flight's start side (no live morph SV in render).
  const restingProgress = isMorphing === handlers.showPlaylist ? 0 : 1
  const backgroundColor = playlist.cover?.primaryColor ?? undefined

  return (
    <View {...slots.containerProps} style={styles.spacer} onLayout={handleLayout}>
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
            coverSlotProps={slots.coverSlotProps}
            onTogglePlay={handlers.handleTogglePlay}
            onCloseDetails={() => handlers.setShowDetails(false)}
          />
        </View>
      )}
      {showList && (
        <View
          style={StyleSheet.absoluteFill}
          aria-hidden={!handlers.showPlaylist}
          pointerEvents={isMorphing ? 'none' : 'auto'}
        >
          <PlaylistInlineView
            audio={audio}
            insets={insets}
            styles={styles}
            scrollY={scrollY}
            blurhash={blurhash}
            playlist={playlist}
            coverStyle={coverStyle}
            isMorphing={isMorphing}
            morphProgress={morphProgress}
            backgroundColor={backgroundColor}
            onAddToPlaylist={onAddToPlaylist}
            listSlotProps={slots.listSlotProps}
            sheetContainerRef={sheetContainerRef}
          />
        </View>
      )}
      {isMorphing && !handlers.showDetails && (
        <MorphArtworkLayer
          audio={audio}
          scrollY={scrollY}
          clipped={showList}
          blurhash={blurhash}
          fallback={fallback}
          progress={morphProgress}
          listRect={slots.listRect}
          coverRect={slots.coverRect}
          restingProgress={restingProgress}
          backgroundColor={backgroundColor}
          clipTop={compactCoverSlot(insets).top}
        />
      )}
    </View>
  )
}
