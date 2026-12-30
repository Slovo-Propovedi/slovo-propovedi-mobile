import { useAtom } from '@reatom/npm-react'
import { type LayoutChangeEvent, StyleSheet, Text, View, type ViewStyle } from 'react-native'
import { type AnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { PressableButton } from 'shared/ui'
import { COLORS, FONT_SIZES, INDENTS, MIN_TOUCH_TARGET, RADIUSES } from 'shared/ui/theme'
import { usePlayerFocusTarget } from '../../lib/usePlayerFocusTarget'
import { queuePagerPageAtom } from '../../model/queuePagerState'
import { PlayerStickyBand } from './PlayerStickyBand'
import { PlaylistInlineHeader } from './PlaylistInlineHeader'
import { PLAYLIST_INLINE_COVER_BLOCK_HEIGHT } from './PlaylistInlineView.styles'

const HISTORY_LABEL = 'История'
const HISTORY_ACCESSIBILITY_LABEL = 'Открыть историю прослушивания'

/**
 * Pinned playlist header cell of the inline queue: the continuation header
 * hosted in the shared player-backdrop band. On non-touch platforms a
 * focusable «История» entry stands in for the touch pull gesture.
 * @param root0 - Band props.
 * @param root0.blurhash - Resolved artwork BlurHash of the current track.
 * @param root0.enterStyle - Queue morph enter pose shared with the header.
 * @param root0.insets - Safe-area insets of the player surface.
 * @param root0.insets.left - Left safe-area inset.
 * @param root0.insets.right - Right safe-area inset.
 * @param root0.insets.top - Top safe-area inset.
 * @param root0.isWide - Whether the wide queue panel layout applies.
 * @param root0.morphProgress - Queue morph progress compensating the band enter offset.
 * @param root0.onLayout - Reports the band cell height for the TV viewport trim.
 * @param root0.onOpenHistory - Opens the history page (non-touch entry).
 * @param root0.playlist - Queue supplying the continuation subtitle.
 * @param root0.scrollY - Live list offset keeping the copy frame on the window.
 */
export const PlaylistInlineStickyBand = ({
  blurhash,
  enterStyle,
  insets,
  isWide = false,
  morphProgress,
  onLayout,
  onOpenHistory,
  playlist,
  scrollY,
}: {
  blurhash?: null | string
  enterStyle?: AnimatedStyle<ViewStyle>
  insets: { left: number; right: number; top: number }
  isWide?: boolean
  morphProgress?: SharedValue<number>
  onLayout?: (event: LayoutChangeEvent) => void
  onOpenHistory?: () => void
  playlist: PlaylistData
  scrollY: SharedValue<number>
}) => {
  const [pagerPage] = useAtom(queuePagerPageAtom)
  const historyFocusRef = usePlayerFocusTarget('openHistory', undefined, pagerPage === 'queue')

  return (
    <PlayerStickyBand
      insets={insets}
      isWide={isWide}
      scrollY={scrollY}
      blurhash={blurhash}
      onLayout={onLayout}
      enterStyle={enterStyle}
      morphProgress={morphProgress}
      pinOffset={isWide ? 0 : PLAYLIST_INLINE_COVER_BLOCK_HEIGHT}
    >
      <View style={styles.entryRow}>
        <View style={styles.headerColumn}>
          <PlaylistInlineHeader playlist={playlist} />
        </View>
        {onOpenHistory ? (
          <PressableButton
            ref={historyFocusRef}
            onPress={onOpenHistory}
            style={styles.entryButton}
            accessibilityLabel={HISTORY_ACCESSIBILITY_LABEL}
          >
            <Text style={styles.entryText}>{HISTORY_LABEL}</Text>
          </PressableButton>
        ) : null}
      </View>
    </PlayerStickyBand>
  )
}

const styles = StyleSheet.create({
  entryButton: {
    backgroundColor: 'transparent',
    borderRadius: RADIUSES.low,
    justifyContent: 'center',
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: INDENTS.low,
    paddingVertical: INDENTS.lowest,
  },
  entryRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  entryText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.base,
    fontWeight: '600',
  },
  headerColumn: {
    flex: 1,
  },
})
