import { StyleSheet, Text, View } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { COLORS, FONT_SIZES } from 'shared/ui/theme'
import { PlayerStickyBand } from './PlayerStickyBand'
import { PlaylistHistoryBandActions } from './PlaylistHistoryBandActions'
import { PLAYLIST_INLINE_STICKY_BAND_HEIGHT } from './PlaylistInlineHeader.styles'

const HISTORY_TITLE = 'История'
const HISTORY_BAND_PIN_OFFSET = 0

/**
 * Sticky band header of the history page: bold «История» left, actions right
 * (non-touch «Очередь» entry and every-platform «Очистить»).
 * @param root0 - Band props.
 * @param root0.blurhash - Resolved artwork BlurHash of the current track.
 * @param root0.clearDisabled - Disables clear while history is empty.
 * @param root0.insets - Safe-area insets of the player surface.
 * @param root0.insets.left - Left safe-area inset.
 * @param root0.insets.right - Right safe-area inset.
 * @param root0.insets.top - Top safe-area inset.
 * @param root0.isWide - Whether the wide queue panel layout applies.
 * @param root0.morphProgress - Queue morph progress compensating the panel slide.
 * @param root0.onBackToQueue - Returns the pager to the queue page.
 * @param root0.onClear - Opens the clear-history confirmation.
 * @param root0.showBackToQueue - Whether the non-touch queue entry is shown.
 */
export const PlaylistHistoryBand = ({
  blurhash,
  clearDisabled = false,
  insets,
  isWide = false,
  morphProgress,
  onBackToQueue,
  onClear,
  showBackToQueue,
}: {
  blurhash?: null | string
  clearDisabled?: boolean
  insets: { left: number; right: number; top: number }
  isWide?: boolean
  morphProgress?: SharedValue<number>
  onBackToQueue: () => void
  onClear: () => void
  showBackToQueue: boolean
}) => (
  <PlayerStickyBand
    insets={insets}
    isWide={isWide}
    blurhash={blurhash}
    pagerPage='history'
    morphProgress={morphProgress}
    pinOffset={HISTORY_BAND_PIN_OFFSET}
  >
    <View style={styles.headerRow}>
      <Text numberOfLines={1} style={styles.title} accessibilityRole='header'>
        {HISTORY_TITLE}
      </Text>
      <PlaylistHistoryBandActions
        onClear={onClear}
        clearDisabled={clearDisabled}
        onBackToQueue={onBackToQueue}
        showBackToQueue={showBackToQueue}
      />
    </View>
  </PlayerStickyBand>
)

const styles = StyleSheet.create({
  headerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    height: PLAYLIST_INLINE_STICKY_BAND_HEIGHT,
    justifyContent: 'space-between',
  },
  title: {
    color: COLORS.white,
    flexShrink: 1,
    fontSize: FONT_SIZES.h2,
    fontWeight: 'bold',
    lineHeight: 30,
  },
})
