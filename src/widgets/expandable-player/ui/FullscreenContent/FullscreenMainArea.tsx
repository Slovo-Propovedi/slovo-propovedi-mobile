import { useMemo, useState } from 'react'
import { StyleSheet, View, type ViewStyle } from 'react-native'
import { type AnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { type PlaylistMenuSlot } from '../../model/PlaylistMenuSlot'
import { useMorphSlots } from '../../model/useMorphSlots'
import { type createStyles } from '../ExpandablePlayer/styles'
import { MorphArtworkLayer } from './MorphArtworkLayer'
import { getMorphFallbackSlots } from './morphFallbackSlots'
import { PlayerMiddleArea } from './PlayerMiddleArea'
import { PlaylistInlineView } from './PlaylistInlineView'
import { type FullscreenHandlers } from './useFullscreenHandlers'

// Middle area of the fullscreen player. It hosts the cover view and the inline
// queue; during the morph both stay mounted and the shared artwork layer bridges
// the two, interpolating one square between their measured slots. At rest only
// the target view remains (cover at p=0, queue at p=1).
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
  playlistMenuComponent,
  scrollY,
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
  playlistMenuComponent?: PlaylistMenuSlot
  scrollY: SharedValue<number>
  styles: ReturnType<typeof createStyles>
  travelY: SharedValue<number>
}) => {
  const [area, setArea] = useState({ height: 0, width: 0 })
  const slots = useMorphSlots(travelY)
  const fallback = useMemo(() => getMorphFallbackSlots(area, insets), [area, insets])
  const showCover = !handlers.showPlaylist || isMorphing
  const showList = handlers.showPlaylist || isMorphing

  return (
    <View
      {...slots.containerProps}
      style={styles.spacer}
      onLayout={event => {
        setArea(event.nativeEvent.layout)
        slots.containerProps.onLayout()
      }}
    >
      {showCover && (
        <View style={StyleSheet.absoluteFill} pointerEvents={isMorphing ? 'none' : 'auto'}>
          <PlayerMiddleArea
            audio={audio}
            styles={styles}
            insets={insets}
            blurhash={blurhash}
            isMorphing={isMorphing}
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
        <View style={StyleSheet.absoluteFill} pointerEvents={isMorphing ? 'none' : 'auto'}>
          <PlaylistInlineView
            audio={audio}
            insets={insets}
            styles={styles}
            scrollY={scrollY}
            playlist={playlist}
            coverStyle={coverStyle}
            isMorphing={isMorphing}
            morphProgress={morphProgress}
            onAddToPlaylist={onAddToPlaylist}
            listSlotProps={slots.listSlotProps}
            playlistMenuComponent={playlistMenuComponent}
          />
        </View>
      )}
      {isMorphing && !handlers.showDetails && (
        <MorphArtworkLayer
          audio={audio}
          blurhash={blurhash}
          fallback={fallback}
          progress={morphProgress}
          listRect={slots.listRect}
          coverRect={slots.coverRect}
        />
      )}
    </View>
  )
}
