import { useAtom } from '@reatom/npm-react'
import { StyleSheet, Text, View } from 'react-native'
import { useIsKeyboardFocus } from '../../lib/focus-visibility/useIsKeyboardFocus'
import { type ListFocusModel } from '../../lib/list-navigation/createListFocusModel'
import { isTVPlatform } from '../../lib/tv/isTVPlatform'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { FONT_SIZES, INDENTS, RADIUSES } from '../theme/themed'
import { withAlpha } from '../theme/withAlpha'
import { useListFocusViewport } from './listFocusViewport'

// Remote-key hint: the key name is drawn as a key cap, the action after it as
// plain text. Only a TV has a D-pad remote, so only a TV ever sees it.
const ENTER_HINT = { action: 'открыть', key: 'Ок' } as const
const EXIT_HINT = { action: 'выйти', key: 'Назад' } as const

// A floating translucent layer over the list: the dimmed theme surface keeps
// the row underneath readable instead of painting an opaque slab on top of it.
const CHIP_SURFACE_ALPHA = 0.92
const CHIP_LINE_ALPHA = 0.6

/**
 * Remote-key hint anchored to the list container viewport. It is the last
 * child of the wrapper and positions itself absolutely over the inner list's
 * measured bounds, so the list scrolls under a chip that stays on the list:
 * «Ок — открыть» while the unentered wrapper owns TV focus, and a sticky
 * «Назад — выйти» for the whole time the list is entered. Nothing otherwise
 * and nothing off TV.
 * @param props - The surface's one focus model and its top clearance.
 * @param props.topInset - Distance from the list top edge in dp; callers pass
 *   the top chrome reserve so the chip floats below the header islands/tab bar
 *   and above the list content, never over the first row.
 * @param props.model - Focus model of the list the chip belongs to.
 */
export const ListFocusHintChip = ({
  model,
  topInset = INDENTS.medium,
}: {
  model: ListFocusModel
  topInset?: number
}) => {
  const { currentTheme } = useTheme()
  const isKeyboardFocus = useIsKeyboardFocus()
  const viewport = useListFocusViewport()
  const [isEntered] = useAtom(model.enteredAtom)
  const [isContainerFocused] = useAtom(model.containerFocusedAtom)

  if (!isTVPlatform() || !isKeyboardFocus) return null
  if (!isEntered && !isContainerFocused) return null

  const hint = isEntered ? EXIT_HINT : ENTER_HINT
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
    position: 'absolute',
    zIndex: 2,
  },
})
