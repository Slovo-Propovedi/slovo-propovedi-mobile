import { Platform, type StyleProp, StyleSheet, type ViewStyle } from 'react-native'
import { INDENTS } from '../theme/themed'
import { type ThemeColors } from '../theme/types'
import { SLIDER_REST_INSET, SLIDER_STACK_GAP } from './slider-layout.lib'

const FOCUS_RING_WIDTH = 2

// Web-only air between the title text and its focus ring, closest spacing
// tokens to the requested 4-6 px vertical / 8-10 px horizontal. The text keeps
// its old pixel position: the horizontal inset moves from the Text to the
// button, and the extra height is cancelled by negative vertical margins.
const TITLE_RING_PADDING_VERTICAL = INDENTS.lowest
const TITLE_RING_PADDING_HORIZONTAL = INDENTS.low

type PressableStyleCallback = (state: { focused: boolean }) => StyleProp<ViewStyle>

const staticStyles = StyleSheet.create({
  itemPressable: { alignSelf: 'flex-start' },
  titleButton: {
    alignSelf: 'flex-start',
    marginVertical: -TITLE_RING_PADDING_VERTICAL,
    paddingHorizontal: TITLE_RING_PADDING_HORIZONTAL,
    paddingVertical: TITLE_RING_PADDING_VERTICAL,
  },
})

// An inset ring: the negative offset draws it inside the element bounds, where
// no later sibling (the adjacent cards) can paint over it.
const createFocusRing = (theme: ThemeColors): ViewStyle =>
  Platform.OS === 'web'
    ? {
        outlineColor: theme.primary,
        outlineOffset: -FOCUS_RING_WIDTH,
        outlineStyle: 'solid',
        outlineWidth: FOCUS_RING_WIDTH,
      }
    : {}

// The pressable host hugs the card on web, so the ring outlines the slide, not
// the wider column stride. Native keeps the untouched TouchableOpacity style.
export const getSliderItemPressableStyle = (
  theme: ThemeColors,
): PressableStyleCallback | undefined =>
  Platform.OS === 'web'
    ? ({ focused }) => [staticStyles.itemPressable, focused && createFocusRing(theme)]
    : undefined

export const getSliderTitlePressableStyle = (
  theme: ThemeColors,
): PressableStyleCallback | undefined =>
  Platform.OS === 'web'
    ? ({ focused }) => [staticStyles.titleButton, focused && createFocusRing(theme)]
    : undefined

export const createSliderStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    flexFill: { flex: 1 },
    slider: { maxWidth: '100%' },
    // Half of the stack gap above and below every slider, so two neighbouring
    // sliders are separated by exactly one title line.
    stackSpacing: {
      marginBottom: SLIDER_STACK_GAP / 2,
      marginTop: SLIDER_STACK_GAP / 2,
    },
    title: {
      color: theme.text,
      fontWeight: '600',
      paddingBottom: INDENTS.middle,
      // The web title button carries the ring padding; the text inset shrinks
      // by the same amount so the title stays on the slider's rest line.
      paddingLeft:
        Platform.OS === 'web'
          ? SLIDER_REST_INSET - TITLE_RING_PADDING_HORIZONTAL
          : SLIDER_REST_INSET,
    },
  })

// Web-only touch arbitration: horizontal is the slider's JS scroll, vertical
// stays with the page/pull-to-refresh.
export const sliderTouchArbitration: ViewStyle = { touchAction: 'pan-y' }
