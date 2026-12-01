import { StyleSheet } from 'react-native'
import { FONT_SIZES, INDENTS, RADIUSES } from 'shared/ui/theme'

export const styles = StyleSheet.create({
  clearButton: {
    alignItems: 'center',
    alignSelf: 'center',
    justifyContent: 'center',
    // Compact like the mic: the pill must fit its whole content on narrow
    // phones, so the button's width comes from icon + padding, not a 48dp
    // minWidth. The touch target is restored by padding + hitSlop.
    minWidth: 0,
    paddingHorizontal: INDENTS.low,
  },
  // Fills the bottom-bar pill; the widget owns background, height and radius.
  // Worst case is a 280dp viewport with the external ✕ shown: the field is then
  // focused, so the retracted tab circle frees the row (~178dp) for the fixed
  // content (padding 16 + magnifier 32 + gaps 8 + borders 2 + input padding 8
  // + compact mic 48 = 114), and the flex input absorbs the rest instead of
  // forcing an intrinsic width.
  container: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    height: '100%',
    // The morph frame owns the left icon and its inset; the input follows it.
    paddingRight: INDENTS.low,
  },
  // Holds the input and the submitted label in one slot, so the label reads in
  // the exact same place the editable text occupied.
  fieldSlot: {
    flex: 1,
    justifyContent: 'center',
    minWidth: 0,
  },
  // The input stays mounted (and keeps its props/caret) while the submitted
  // label is shown over it.
  hiddenInput: {
    opacity: 0,
  },
  input: {
    borderRadius: RADIUSES.middle,
    flex: 1,
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    lineHeight: FONT_SIZES.lg + INDENTS.lowest,
    // react-native-web gives flex items `min-width: auto`, so the field keeps
    // its intrinsic DOM width and pushes the trailing button past the pill.
    // `minWidth: 0` is what allows the row to actually shrink the input.
    minWidth: 0,
    paddingHorizontal: INDENTS.lowest,
    paddingVertical: 0,
    textAlignVertical: 'center',
  },
  micButton: {
    alignItems: 'center',
    alignSelf: 'center',
    justifyContent: 'center',
    // Same reason as `clearButton`: icon + horizontal padding stays compact
    // (32 + 2×8 = 48dp), while the 48dp/44dp touch target is provided by the
    // IconButton's minHeight and the hitSlop passed by the caller.
    minWidth: 0,
    paddingHorizontal: INDENTS.low,
  },
  // The row overflows to the right and is clipped; the mask fade (the same
  // edge fade the mini player uses for its titles) hides the clipped tail
  // instead of drawing an ellipsis into the glass. The wrapper is a centering
  // row: its content-height MaskedView is centred vertically, while the masked
  // content stays full-width so the fade remains pinned to the field edge.
  submittedFade: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  submittedFadeContent: {
    width: '100%',
  },
  submittedOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
  },
  submittedRow: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  submittedText: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    lineHeight: FONT_SIZES.lg + INDENTS.lowest,
  },
  // Aligns the query with the editable text it replaces; both texts keep their
  // intrinsic width and run under the trailing fade.
  submittedTextQuery: {
    paddingLeft: INDENTS.lowest,
  },
  // Web only: react-native-web renders the input as a DOM field, whose default
  // focus ring the design does not use (focus is shown by the caret alone).
  // StyleSheet has no platform branch, so `SearchBar` applies this only when
  // `Platform.OS` is web.
  webInputOutline: {
    outlineColor: 'transparent',
    outlineWidth: 0,
  },
})
