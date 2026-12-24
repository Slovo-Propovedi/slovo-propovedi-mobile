import { type LayoutChangeEvent, StyleSheet, Text, View, type ViewStyle } from 'react-native'
import { type AnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { PressableButton } from 'shared/ui'
import {
  FONT_SIZES,
  INDENTS,
  MIN_TOUCH_TARGET,
  RADIUSES,
  useTheme,
  withAlpha,
} from 'shared/ui/theme'
import { usePlayerFocusTarget } from '../../lib/usePlayerFocusTarget'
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
 * @param root0.onLayout - Reports the band cell height for the TV viewport trim.
 * @param root0.onOpenHistory - Opens the history page (non-touch entry).
 * @param root0.playlist - Queue supplying the continuation subtitle.
 * @param root0.scrollY - Live list offset keeping the copy frame on the window.
 */
export const PlaylistInlineStickyBand = ({
  blurhash,
  enterStyle,
  insets,
  onLayout,
  onOpenHistory,
  playlist,
  scrollY,
}: {
  blurhash?: null | string
  enterStyle?: AnimatedStyle<ViewStyle>
  insets: { left: number; right: number; top: number }
  onLayout?: (event: LayoutChangeEvent) => void
  onOpenHistory?: () => void
  playlist: PlaylistData
  scrollY: SharedValue<number>
}) => {
  const { currentTheme } = useTheme()
  const historyFocusRef = usePlayerFocusTarget('openHistory')

  return (
    <PlayerStickyBand
      insets={insets}
      scrollY={scrollY}
      blurhash={blurhash}
      onLayout={onLayout}
      enterStyle={enterStyle}
      pinOffset={PLAYLIST_INLINE_COVER_BLOCK_HEIGHT}
    >
      <View style={styles.entryRow}>
        <View style={styles.headerColumn}>
          <PlaylistInlineHeader playlist={playlist} />
        </View>
        {onOpenHistory ? (
          <PressableButton
            ref={historyFocusRef}
            onPress={onOpenHistory}
            accessibilityLabel={HISTORY_ACCESSIBILITY_LABEL}
            style={[styles.entryButton, { backgroundColor: withAlpha(currentTheme.primary, 0.16) }]}
          >
            <Text style={[styles.entryText, { color: currentTheme.primary }]}>{HISTORY_LABEL}</Text>
          </PressableButton>
        ) : null}
      </View>
    </PlayerStickyBand>
  )
}

const styles = StyleSheet.create({
  entryButton: {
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
    fontSize: FONT_SIZES.base,
    fontWeight: '600',
  },
  headerColumn: {
    flex: 1,
  },
})
