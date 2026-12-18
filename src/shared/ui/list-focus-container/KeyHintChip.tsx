import { Fragment } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { FONT_SIZES, INDENTS, RADIUSES } from '../theme/themed'
import { withAlpha } from '../theme/withAlpha'
import { useListFocusViewport } from './listFocusViewport'

export interface KeyHint {
  action: string
  key: string
}

// A floating translucent layer over the list: the dimmed theme surface keeps
// the row underneath readable instead of painting an opaque slab on top of it.
const CHIP_SURFACE_ALPHA = 0.92
const CHIP_LINE_ALPHA = 0.6

/**
 * Floating key-cap hints anchored to the list container viewport: the key name
 * is drawn as a key cap, the action after it as plain text, and several hints
 * are separated by a middle dot. It is the last child of the wrapper and
 * positions itself absolutely over the inner list's measured bounds, so the
 * list scrolls under a chip that stays on the list.
 * @param props - Hint pairs and the list top clearance.
 * @param props.hints - Key/action pairs shown left to right.
 * @param props.topInset - Distance from the list top edge in dp; callers pass
 *   the top chrome reserve so the chip floats below the header islands/tab bar
 *   and above the list content, never over the first row.
 */
export const KeyHintChip = ({
  hints,
  topInset = INDENTS.medium,
}: {
  hints: readonly KeyHint[]
  topInset?: number
}) => {
  const { currentTheme } = useTheme()
  const viewport = useListFocusViewport()
  // Before the list reports its own layout, fall back to the wrapper box.
  const anchorStyle =
    viewport === null
      ? { left: 0, right: 0, top: topInset }
      : { left: viewport.left, top: viewport.top + topInset, width: viewport.width }

  return (
    <View pointerEvents='none' style={[styles.layer, anchorStyle]}>
      <View
        style={[
          styles.chip,
          {
            backgroundColor: withAlpha(currentTheme.surface, CHIP_SURFACE_ALPHA),
            borderColor: withAlpha(currentTheme.textMuted, CHIP_LINE_ALPHA),
          },
        ]}
      >
        {hints.map((hint, index) => (
          <Fragment key={`${hint.key}-${hint.action}`}>
            {index > 0 && (
              <Text style={[styles.separator, { color: currentTheme.textMuted }]}>·</Text>
            )}
            <View style={styles.hint}>
              <View
                style={[
                  styles.keycap,
                  { borderColor: withAlpha(currentTheme.text, CHIP_LINE_ALPHA) },
                ]}
              >
                <Text style={[styles.keycapText, { color: currentTheme.text }]}>{hint.key}</Text>
              </View>
              <Text style={[styles.action, { color: currentTheme.text }]}>{hint.action}</Text>
            </View>
          </Fragment>
        ))}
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
  hint: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: INDENTS.low,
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
    position: 'absolute',
    zIndex: 2,
  },
  separator: {
    fontSize: FONT_SIZES.base,
    fontWeight: '600',
  },
})
