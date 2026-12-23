import { Fragment } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { FONT_SIZES, INDENTS, RADIUSES } from '../theme/themed'
import { withAlpha } from '../theme/withAlpha'

export interface KeyHint {
  action: string
  key: string
}

// A floating translucent chip: the dimmed theme surface keeps the content
// underneath readable instead of painting an opaque slab on top of it.
const CHIP_SURFACE_ALPHA = 0.92
const CHIP_LINE_ALPHA = 0.6

/**
 * Floating key-cap hint body shared by the list region chips and the
 * per-element arrow-group chips: the key name is drawn as a key cap, the
 * action after it as plain text, and several hints are separated by a dot.
 * @param props - Key/action pairs shown left to right.
 * @param props.dense - Tighten the vertical padding for surfaces with a tight gap.
 * @param props.hints - Hint pairs.
 */
export const KeyHintCapsule = ({
  dense = false,
  hints,
}: {
  dense?: boolean
  hints: readonly KeyHint[]
}) => {
  const { currentTheme } = useTheme()

  return (
    <View
      style={[
        styles.chip,
        dense && styles.chipDense,
        {
          backgroundColor: withAlpha(currentTheme.surface, CHIP_SURFACE_ALPHA),
          borderColor: withAlpha(currentTheme.textMuted, CHIP_LINE_ALPHA),
        },
      ]}
    >
      {hints.map((hint, index) => {
        // Earlier segments keep their full width; only the trailing wording
        // yields with an ellipsis so the key badges and primary action stay
        // readable on narrow screens.
        const isTrailingHint = index === hints.length - 1

        return (
          <Fragment key={`${hint.key}-${hint.action}`}>
            {index > 0 && (
              <Text style={[styles.separator, { color: currentTheme.textMuted }]}>·</Text>
            )}
            <View style={[styles.hint, isTrailingHint && styles.hintShrinkable]}>
              <View
                style={[
                  styles.keycap,
                  { borderColor: withAlpha(currentTheme.text, CHIP_LINE_ALPHA) },
                ]}
              >
                <Text style={[styles.keycapText, { color: currentTheme.text }]}>{hint.key}</Text>
              </View>
              <Text
                numberOfLines={1}
                ellipsizeMode='tail'
                style={[styles.action, { color: currentTheme.text }]}
              >
                {hint.action}
              </Text>
            </View>
          </Fragment>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  action: {
    flexShrink: 1,
    fontSize: FONT_SIZES.base,
    fontWeight: '600',
    minWidth: 0,
  },
  chip: {
    alignItems: 'center',
    borderRadius: RADIUSES.round,
    borderWidth: 1,
    flexDirection: 'row',
    gap: INDENTS.low,
    maxWidth: '100%',
    paddingHorizontal: INDENTS.middle,
    paddingVertical: INDENTS.low,
  },
  chipDense: {
    paddingVertical: INDENTS.lowest,
  },
  hint: {
    alignItems: 'center',
    flexDirection: 'row',
    flexShrink: 0,
    gap: INDENTS.low,
  },
  hintShrinkable: {
    flexShrink: 1,
    minWidth: 0,
  },
  keycap: {
    borderRadius: RADIUSES.low,
    borderWidth: 1,
    flexShrink: 0,
    paddingHorizontal: INDENTS.low,
    paddingVertical: 1,
  },
  keycapText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  separator: {
    flexShrink: 0,
    fontSize: FONT_SIZES.base,
    fontWeight: '600',
  },
})
