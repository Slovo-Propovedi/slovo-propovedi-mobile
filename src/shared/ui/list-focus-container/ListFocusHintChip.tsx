import { useAtom } from '@reatom/npm-react'
import { StyleSheet, Text, View } from 'react-native'
import { type ListFocusModel } from '../../lib/list-navigation/createListFocusModel'
import { isTVPlatform } from '../../lib/tv/isTVPlatform'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { FONT_SIZES, INDENTS, RADIUSES } from '../theme/themed'
import { withAlpha } from '../theme/withAlpha'

// Remote-key hints: the key name is drawn as a key cap, the action after it as
// plain text. Only a TV has a D-pad remote, so only a TV ever sees these.
const HINTS = {
  enter: { action: 'открыть', key: 'Ок' },
  exit: { action: 'выйти из списка', key: 'Назад' },
} as const

// A floating translucent layer over the list: the dimmed theme surface keeps
// the row underneath readable instead of painting an opaque slab on top of it.
const CHIP_SURFACE_ALPHA = 0.92
const CHIP_LINE_ALPHA = 0.6

/**
 * Remote-key hint pinned to the list viewport top. It is the last child of the
 * viewport-filling wrapper and positions itself absolutely, so the list scrolls
 * under a hint that never leaves the screen: «Ок — открыть» while the wrapper
 * owns TV focus, «Назад — выйти из списка» once the list is entered, nothing
 * otherwise and nothing off TV.
 * @param props - The surface's one focus model and its top clearance.
 * @param props.topInset - Distance from the list top edge in dp; callers pass
 *   the top chrome reserve so the hint floats below the header islands/tab bar
 *   and above the list content, never over the first row.
 * @param props.model - Focus model of the list the hint belongs to.
 */
export const ListFocusHintChip = ({
  model,
  topInset = INDENTS.medium,
}: {
  model: ListFocusModel
  topInset?: number
}) => {
  const { currentTheme } = useTheme()
  const [isContainerFocused] = useAtom(model.containerFocusedAtom)
  const [isEntered] = useAtom(model.enteredAtom)

  if (!isTVPlatform()) return null
  // The entered chip is honest on its own state (native focus return can lag);
  // the OK chip is only shown once the wrapper really owns focus.
  if (!isEntered && !isContainerFocused) return null

  const hint = isEntered ? HINTS.exit : HINTS.enter

  return (
    <View pointerEvents='none' style={[styles.layer, { top: topInset }]}>
      <View
        style={[
          styles.chip,
          {
            backgroundColor: withAlpha(currentTheme.surface, CHIP_SURFACE_ALPHA),
            borderColor: withAlpha(currentTheme.textMuted, CHIP_LINE_ALPHA),
          },
        ]}
      >
        <View
          style={[styles.keycap, { borderColor: withAlpha(currentTheme.text, CHIP_LINE_ALPHA) }]}
        >
          <Text style={[styles.keycapText, { color: currentTheme.text }]}>{hint.key}</Text>
        </View>
        <Text style={[styles.action, { color: currentTheme.text }]}>{hint.action}</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  action: {
    fontSize: FONT_SIZES.base,
    fontWeight: '600',
  },
  chip: {
    alignItems: 'center',
    borderRadius: RADIUSES.round,
    borderWidth: 1,
    flexDirection: 'row',
    gap: INDENTS.low,
    paddingHorizontal: INDENTS.middle,
    paddingVertical: INDENTS.low,
  },
  keycap: {
    borderRadius: RADIUSES.low,
    borderWidth: 1,
    paddingHorizontal: INDENTS.low,
    paddingVertical: 1,
  },
  keycapText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  layer: {
    alignItems: 'center',
    left: 0,
    position: 'absolute',
    right: 0,
  },
})
