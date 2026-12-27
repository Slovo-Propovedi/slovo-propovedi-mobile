import { useAtom } from '@reatom/npm-react'
import { StyleSheet, Text, View } from 'react-native'
import { PressableButton } from 'shared/ui'
import { COLORS, FONT_SIZES, INDENTS, MIN_TOUCH_TARGET, RADIUSES } from 'shared/ui/theme'
import { usePlayerFocusTarget } from '../../lib/usePlayerFocusTarget'
import { queuePagerPageAtom } from '../../model/queuePagerState'

const CLEAR_LABEL = 'Очистить'
const CLEAR_ACCESSIBILITY_LABEL = 'Очистить историю'
const QUEUE_LABEL = 'Очередь'
const QUEUE_ACCESSIBILITY_LABEL = 'Вернуться к очереди'

/**
 * Actions of the history sticky band: the non-touch «Очередь» return entry
 * and the «Очистить» button (present on every platform, disabled while the
 * history is empty) with at least a 48 dp touch target.
 * @param root0 - Action props.
 * @param root0.clearDisabled - Disables clear while history is empty.
 * @param root0.onBackToQueue - Returns the pager to the queue page.
 * @param root0.onClear - Opens the clear-history confirmation.
 * @param root0.showBackToQueue - Whether the non-touch queue entry is shown.
 */
export const PlaylistHistoryBandActions = ({
  clearDisabled = false,
  onBackToQueue,
  onClear,
  showBackToQueue,
}: {
  clearDisabled?: boolean
  onBackToQueue: () => void
  onClear: () => void
  showBackToQueue: boolean
}) => {
  const [pagerPage] = useAtom(queuePagerPageAtom)
  const queueFocusRef = usePlayerFocusTarget('backToQueue', undefined, pagerPage === 'history')

  return (
    <View style={styles.actions}>
      {showBackToQueue ? (
        <PressableButton
          ref={queueFocusRef}
          style={styles.button}
          onPress={onBackToQueue}
          accessibilityLabel={QUEUE_ACCESSIBILITY_LABEL}
        >
          <Text style={styles.buttonText}>{QUEUE_LABEL}</Text>
        </PressableButton>
      ) : null}
      <PressableButton
        onPress={onClear}
        disabled={clearDisabled}
        accessibilityLabel={CLEAR_ACCESSIBILITY_LABEL}
        style={[styles.button, clearDisabled ? styles.buttonDisabled : undefined]}
      >
        <Text style={styles.buttonText}>{CLEAR_LABEL}</Text>
      </PressableButton>
    </View>
  )
}

const styles = StyleSheet.create({
  actions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: INDENTS.low,
  },
  button: {
    backgroundColor: 'transparent',
    borderRadius: RADIUSES.low,
    justifyContent: 'center',
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: INDENTS.low,
    paddingVertical: INDENTS.lowest,
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  buttonText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.base,
    fontWeight: '600',
  },
})
