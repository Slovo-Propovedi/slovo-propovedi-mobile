import { useAtom, useCtx } from '@reatom/npm-react'
import { memo, type RefObject, useCallback, useLayoutEffect } from 'react'
import { View, type ViewInstance } from 'react-native'
import { type SharedValue, useAnimatedStyle, useReducedMotion } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { useNonTouchPlatform } from 'shared/lib/tv'
import { getQueueFlightOffset } from '../../lib/queueFlightOffset'
import { requestQueuePagerBandFocus } from '../../model/playerFocusRequest'
import { animateQueuePagerTo } from '../../model/queuePagerControls'
import { queuePagerPageAtom, queuePagerProgressSv } from '../../model/queuePagerState'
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
    blurhash,
    insets,
    isMorphing = false,
    isOpen = false,
    isWide = false,
    morphProgress,
    onAddToPlaylist,
    playlist,
    scrollY,
    sheetContainerRef,
  }: {
    audio: AudioPlayerData
    blurhash?: null | string
    insets: { left: number; right: number; top: number }
    isMorphing?: boolean
    isOpen?: boolean
    isWide?: boolean
    morphProgress: SharedValue<number>
    onAddToPlaylist?: (sermon: AudioPlayerData) => void
    playlist: PlaylistData
    scrollY: SharedValue<number>
    /** Ref of the inline queue container node (web focus handoff). */
    sheetContainerRef?: RefObject<null | ViewInstance>
  }) => {
    const { handleBandLayout, handleCoverLayout, headerBlockHeight } =
      usePlaylistInlineHeaderHeight()
    const reducedMotion = useReducedMotion()
    const isNonTouch = useNonTouchPlatform()
    const ctx = useCtx()
    const [, setPagerPage] = useAtom(queuePagerPageAtom)
    const enterStyle = useAnimatedStyle(() => {
      const offset = getQueueFlightOffset({
        morphQ: morphProgress.value,
        reducedMotion,
        wide: isWide,
      })

      return { opacity: offset.enterOpacity, transform: [{ translateY: offset.enterY }] }
    })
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
      <View style={playlistInlineRoot(insets, isWide)}>
        <QueuePager
          insets={insets}
          isOpen={isOpen}
          isWide={isWide}
          audioId={audio.id}
          blurhash={blurhash}
          queueScrollY={scrollY}
          isMorphing={isMorphing}
          morphProgress={morphProgress}
        >
          {isCascadeOpen => (
            <PlaylistInlineQueuePage
              audio={audio}
              insets={insets}
              isOpen={isOpen}
              isWide={isWide}
              scrollY={scrollY}
              blurhash={blurhash}
              playlist={playlist}
              enterStyle={enterStyle}
              isMorphing={isMorphing}
              morphProgress={morphProgress}
              isCascadeOpen={isCascadeOpen}
              onAddToPlaylist={onAddToPlaylist}
              handleBandLayout={handleBandLayout}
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
