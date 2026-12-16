import { Platform, StyleSheet, type ViewStyle } from 'react-native'
import { INDENTS } from '../theme/themed'
import { type ThemeColors } from '../theme/types'
import { webNoFocusOutlineStyle } from '../webFocusOutline'
import { SLIDER_REST_INSET, SLIDER_STACK_GAP } from './slider-layout.lib'

// Air between the title text and its focus ring, closest spacing tokens to the
// requested 4-6 px vertical / 8-10 px horizontal. The text keeps its old pixel
// position: the horizontal inset moves from the Text to the ring host (the web
// button, or the Android content-hugging bounds view), and the extra height is
// cancelled by negative vertical margins.
const TITLE_RING_PADDING_VERTICAL = INDENTS.lowest
const TITLE_RING_PADDING_HORIZONTAL = INDENTS.low
const HUG_CONTENT = 'flex-start'

// Both hosts draw our own `SliderFocusRing`, so the browser's `:focus-visible`
// ring must not stack a second outline on top of it.
const staticStyles = StyleSheet.create({
  itemBounds: { alignSelf: HUG_CONTENT },
  itemPressable: { ...webNoFocusOutlineStyle, alignSelf: HUG_CONTENT },
  titleButton: {
    ...webNoFocusOutlineStyle,
    alignSelf: HUG_CONTENT,
    marginVertical: -TITLE_RING_PADDING_VERTICAL,
    paddingHorizontal: TITLE_RING_PADDING_HORIZONTAL,
    paddingVertical: TITLE_RING_PADDING_VERTICAL,
  },
})

// The pressable host hugs the card on web, so the ring outlines the slide, not
// the wider column stride. Applied only when `Platform.OS` is web.
export const webSliderItemPressableStyle: ViewStyle = staticStyles.itemPressable

// Android: the pressable stretches to the column stride (the touch surface
// stays unchanged), so the ring fills a content-hugging host around the card
// itself and stops at the slide edge instead of the next-card gap.
export const androidSliderItemBoundsStyle: ViewStyle = staticStyles.itemBounds

// The title button hugs its text (+chevron) on web; the overlay ring is drawn
// on these bounds, so the button padding is what keeps the ring off the glyphs.
export const webSliderTitlePressableStyle: ViewStyle = staticStyles.titleButton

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
      // The web title button carries the ring padding; the text inset shrinks
      // by the same amount so the title stays on the slider's rest line.
      // Android moves the inset and spacing to `titleBounds` instead.
      paddingBottom: Platform.OS === 'android' ? 0 : INDENTS.middle,
      paddingLeft:
        Platform.OS === 'web'
          ? SLIDER_REST_INSET - TITLE_RING_PADDING_HORIZONTAL
          : Platform.OS === 'android'
            ? 0
            : SLIDER_REST_INSET,
    },
    // Web: the title is a later-painted sibling of the cards row, so without a
    // stacking order of its own the row (and its transparent box) clips the
    // title's ring. One level above the list keeps the whole ring visible.
    titleArea: Platform.OS === 'web' ? { zIndex: 1 } : {},
    // Android: content-hugging host of the title text and its focus ring. The
    // pressable stays the full-row touch target; only the ring is tight.
    titleBounds:
      Platform.OS === 'android'
        ? {
            alignSelf: HUG_CONTENT,
            marginBottom: INDENTS.middle,
            marginLeft: SLIDER_REST_INSET - TITLE_RING_PADDING_HORIZONTAL,
            paddingHorizontal: TITLE_RING_PADDING_HORIZONTAL,
          }
        : {},
  })

// Web-only scroll host: horizontal is the slider's JS scroll, vertical stays
// with the page/pull-to-refresh, and the host never draws a UA focus outline.
export const sliderScrollHostStyle: ViewStyle = {
  outlineStyle: 'none',
  touchAction: 'pan-y',
}
