import { useAtom, useCtx } from '@reatom/npm-react'
import { memo, type RefObject, useCallback, useLayoutEffect } from 'react'
import { View, type ViewInstance, type ViewStyle } from 'react-native'
import {
  type AnimatedStyle,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
} from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { useNonTouchPlatform } from 'shared/lib/tv'
import { getListEnterPose } from '../../lib/getMorphPoses'
import { requestQueuePagerBandFocus } from '../../model/playerFocusRequest'
import { animateQueuePagerTo } from '../../model/queuePagerControls'
import { queuePagerPageAtom, queuePagerProgressSv } from '../../model/queuePagerState'
import { type MorphSlotProps } from '../../model/useMorphSlots'
import { type createStyles } from '../ExpandablePlayer/styles'
import { PlaylistInlineQueuePage } from './PlaylistInlineQueuePage'
import { playlistInlineRoot } from './PlaylistInlineView.styles'
import { QueuePager } from './QueuePager'
import { usePlaylistInlineHeaderHeight } from './usePlaylistInlineHeaderHeight'

/**
 * Full list-mode surface of the fullscreen player: the two-page pager with the
 * history page above and the continuation queue below. The clip area clips
 * both pages at the panel edge. The pinned band paints no flat fill: it hosts
 * an opaque copy of the player backdrop, so queue rows hard-clip under the
 * header while the band reads as transparent.
 */
export const PlaylistInlineView = memo(
  ({
    audio,
    backgroundColor,
    blurhash,
    coverStyle,
    insets,
    isMorphing = false,
    listSlotProps,
    morphProgress,
    onAddToPlaylist,
    playlist,
    scrollY,
    sheetContainerRef,
    styles,
  }: {
    audio: AudioPlayerData
    backgroundColor?: string
    blurhash?: null | string
    coverStyle?: AnimatedStyle<ViewStyle>
    insets: { left: number; right: number; top: number }
    isMorphing?: boolean
    listSlotProps?: MorphSlotProps
    morphProgress: SharedValue<number>
    onAddToPlaylist?: (sermon: AudioPlayerData) => void
    playlist: PlaylistData
    scrollY: SharedValue<number>
    /** Ref of the inline queue container node (web focus handoff). */
    sheetContainerRef?: RefObject<null | ViewInstance>
    styles: ReturnType<typeof createStyles>
  }) => {
    const { handleBandLayout, handleCoverLayout, headerBlockHeight } =
      usePlaylistInlineHeaderHeight()
    const reducedMotion = useReducedMotion()
    const isNonTouch = useNonTouchPlatform()
    const ctx = useCtx()
    const [, setPagerPage] = useAtom(queuePagerPageAtom)
    const enterStyle = useAnimatedStyle(() => {
      const pose = getListEnterPose(morphProgress.value, reducedMotion)

      return { opacity: pose.opacity, transform: [{ translateY: pose.translateY }] }
    })
    // The compact artwork fades on the same beat as the content but stays put
    // (no slide): the shared layer owns the flight and the row's own cover
    // takes over under this fade, so the handoff never blanks the slot.
    const artworkEnterStyle = useAnimatedStyle(() => ({
      opacity: getListEnterPose(morphProgress.value, reducedMotion).opacity,
    }))
    const handleOpenHistory = useCallback(() => {
      animateQueuePagerTo(queuePagerProgressSv, 'history', true)
      setPagerPage('history')
      requestQueuePagerBandFocus(ctx, 'backToQueue')
    }, [ctx, setPagerPage])

    // Each open remounts the list at the top; clear the shared offset so a
    // close-from-scrolled hand-off to the morph layer starts honestly. Pre-paint
    // so the band copy cannot evaluate one frame against a stale offset.
    useLayoutEffect(() => {
      scrollY.value = 0
    }, [scrollY])

    return (
      <View style={playlistInlineRoot(insets)}>
        <QueuePager
          insets={insets}
          audioId={audio.id}
          blurhash={blurhash}
          queueScrollY={scrollY}
          isMorphing={isMorphing}
        >
          {isCascadeOpen => (
            <PlaylistInlineQueuePage
              audio={audio}
              insets={insets}
              styles={styles}
              scrollY={scrollY}
              blurhash={blurhash}
              playlist={playlist}
              coverStyle={coverStyle}
              enterStyle={enterStyle}
              isMorphing={isMorphing}
              isCascadeOpen={isCascadeOpen}
              listSlotProps={listSlotProps}
              backgroundColor={backgroundColor}
              onAddToPlaylist={onAddToPlaylist}
              handleBandLayout={handleBandLayout}
              artworkEnterStyle={artworkEnterStyle}
              handleCoverLayout={handleCoverLayout}
              headerBlockHeight={headerBlockHeight}
              sheetContainerRef={sheetContainerRef}
              onOpenHistory={isNonTouch ? handleOpenHistory : undefined}
            />
          )}
        </QueuePager>
      </View>
    )
  },
)
