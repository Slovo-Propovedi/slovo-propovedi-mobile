import { useMemo, useState } from 'react'
import { StyleSheet, View, type ViewStyle } from 'react-native'
import { type AnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { type PlaylistMenuSlot } from '../../model/PlaylistMenuSlot'
import { useMorphSlots } from '../../model/useMorphSlots'
import { usePlaylistTopBlockHide } from '../../model/usePlaylistTopBlockHide'
import { type createStyles } from '../ExpandablePlayer/styles'
import { MorphArtworkLayer } from './MorphArtworkLayer'
import { getMorphFallbackSlots } from './morphFallbackSlots'
import { PlayerMiddleArea } from './PlayerMiddleArea'
import { PlaylistInlineView } from './PlaylistInlineView'
import { compactCoverSlot } from './PlaylistInlineView.styles'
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
  playlistMenuComponent?: PlaylistMenuSlot
  scrollY: SharedValue<number>
  showCover: boolean
  styles: ReturnType<typeof createStyles>
  travelY: SharedValue<number>
}) => {
  const [area, setArea] = useState({ height: 0, width: 0 })
  const [compactRowHeight, setCompactRowHeight] = useState(0)
  const slots = useMorphSlots(travelY)
  const blockHide = usePlaylistTopBlockHide(scrollY, compactRowHeight)
  const fallback = useMemo(() => getMorphFallbackSlots(area, insets), [area, insets])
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
            compactRowHeight={compactRowHeight}
            listSlotProps={slots.listSlotProps}
            compactStyle={blockHide.compactStyle}
            overlayStyle={blockHide.overlayStyle}
            isCompactRowHidden={blockHide.isHidden}
            playlistMenuComponent={playlistMenuComponent}
            onCompactRowHeightChange={setCompactRowHeight}
          />
        </View>
      )}
      {!handlers.showDetails && (
        <MorphArtworkLayer
          audio={audio}
          blurhash={blurhash}
          fallback={fallback}
          coverStyle={coverStyle}
          progress={morphProgress}
          listRect={slots.listRect}
          coverRect={slots.coverRect}
          clipTop={showList ? compactCoverSlot(insets).top : undefined}
          backgroundColor={playlist.cover?.primaryColor ?? 'transparent'}
          compactStyle={handlers.showPlaylist ? blockHide.compactStyle : undefined}
        />
      )}
    </View>
  )
}
