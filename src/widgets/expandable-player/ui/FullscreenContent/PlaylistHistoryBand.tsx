import { StyleSheet, Text, View } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { PressableButton } from 'shared/ui'
import { FONT_SIZES, INDENTS, RADIUSES, useTheme, withAlpha } from 'shared/ui/theme'
import { PlayerStickyBand } from './PlayerStickyBand'
import { PLAYLIST_INLINE_STICKY_BAND_HEIGHT } from './PlaylistInlineHeader.styles'

const HISTORY_TITLE = 'История'
const CLEAR_LABEL = 'Очистить'
const CLEAR_ACCESSIBILITY_LABEL = 'Очистить историю'
const QUEUE_LABEL = 'Очередь'
const QUEUE_ACCESSIBILITY_LABEL = 'Вернуться к очереди'
const HISTORY_BAND_PIN_OFFSET = 0

/**
 * Sticky band header of the history page: bold «История» left, actions right.
 * On non-touch platforms (desktop web and TV) a focusable «Очередь» entry
 * stands in for the touch pull gesture; «Очистить» is present everywhere.
 * @param root0 - Band props.
 * @param root0.blurhash - Resolved artwork BlurHash of the current track.
 * @param root0.clearDisabled - Disables clear while history is empty.
 * @param root0.insets - Safe-area insets of the player surface.
 * @param root0.insets.left - Left safe-area inset.
 * @param root0.insets.right - Right safe-area inset.
 * @param root0.insets.top - Top safe-area inset.
 * @param root0.onBackToQueue - Returns the pager to the queue page.
 * @param root0.onClear - Opens the clear-history confirmation.
 * @param root0.scrollY - Live list offset keeping the copy frame on the window.
 * @param root0.showBackToQueue - Whether the non-touch queue entry is shown.
 */
export const PlaylistHistoryBand = ({
  blurhash,
  clearDisabled = false,
  insets,
  onBackToQueue,
  onClear,
  scrollY,
  showBackToQueue,
}: {
  blurhash?: null | string
  clearDisabled?: boolean
  insets: { left: number; right: number; top: number }
  onBackToQueue: () => void
  onClear: () => void
  scrollY: SharedValue<number>
  showBackToQueue: boolean
}) => {
  const { currentTheme } = useTheme()

  return (
    <PlayerStickyBand
      insets={insets}
      scrollY={scrollY}
      blurhash={blurhash}
      pinOffset={HISTORY_BAND_PIN_OFFSET}
    >
      <View style={styles.headerRow}>
        <Text
          numberOfLines={1}
          accessibilityRole='header'
          style={[styles.title, { color: currentTheme.text }]}
        >
          {HISTORY_TITLE}
        </Text>
        <View style={styles.actions}>
          {showBackToQueue ? (
            <PressableButton
              onPress={onBackToQueue}
              accessibilityLabel={QUEUE_ACCESSIBILITY_LABEL}
              style={[styles.button, { backgroundColor: withAlpha(currentTheme.primary, 0.16) }]}
            >
              <Text style={[styles.buttonText, { color: currentTheme.primary }]}>
                {QUEUE_LABEL}
              </Text>
            </PressableButton>
          ) : null}
          <PressableButton
            onPress={onClear}
            disabled={clearDisabled}
            accessibilityLabel={CLEAR_ACCESSIBILITY_LABEL}
            style={[
              styles.button,
              { backgroundColor: withAlpha(currentTheme.text, 0.1) },
              clearDisabled ? styles.buttonDisabled : undefined,
            ]}
          >
            <Text style={[styles.buttonText, { color: currentTheme.text }]}>{CLEAR_LABEL}</Text>
          </PressableButton>
        </View>
      </View>
    </PlayerStickyBand>
  )
}

const styles = StyleSheet.create({
  actions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: INDENTS.low,
  },
  button: {
    borderRadius: RADIUSES.low,
    paddingHorizontal: INDENTS.low,
    paddingVertical: INDENTS.lowest,
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  buttonText: {
    fontSize: FONT_SIZES.base,
    fontWeight: '600',
  },
  headerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    height: PLAYLIST_INLINE_STICKY_BAND_HEIGHT,
    justifyContent: 'space-between',
  },
  title: {
    flexShrink: 1,
    fontSize: FONT_SIZES.h2,
    fontWeight: 'bold',
    lineHeight: 30,
  },
})
