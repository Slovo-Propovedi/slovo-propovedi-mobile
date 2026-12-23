import { StyleSheet } from 'react-native'
import { MODAL_MIN_WIDTH } from 'shared/ui/modal.styles'
import { FONT_SIZES, INDENTS, MIN_TOUCH_TARGET, RADIUSES } from 'shared/ui/theme'

export const SWATCH_SIZE = 36
const HEX_DIGITS = 6
// Six monospace digits at FONT_SIZES.base (≈0.62em per glyph) plus a pixel of
// headroom: the field never grows when it takes focus or holds the longest value.
export const HEX_INPUT_WIDTH = Math.ceil(HEX_DIGITS * FONT_SIZES.base * 0.62) + 1
// The visual action button shrinks below the 48dp touch target so the colour
// rows stay tight; hitSlop restores the full target around it.
export const COLOR_ACTION_SIZE = 40
export const COLOR_ACTION_HIT_SLOP = (MIN_TOUCH_TARGET - COLOR_ACTION_SIZE) / 2

export const styles = StyleSheet.create({
  centered: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  changeOverlay: {
    position: 'absolute',
    right: INDENTS.low,
    top: INDENTS.low,
  },
  colorActionButton: {
    alignItems: 'center',
    borderRadius: RADIUSES.low,
    height: COLOR_ACTION_SIZE,
    justifyContent: 'center',
    minHeight: COLOR_ACTION_SIZE,
    minWidth: COLOR_ACTION_SIZE,
    width: COLOR_ACTION_SIZE,
  },
  colorRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: INDENTS.low,
    marginTop: INDENTS.low,
  },
  colorRowLabel: { flex: 1, fontSize: FONT_SIZES.base, fontWeight: '600' },
  componentInput: {
    borderRadius: RADIUSES.low,
    borderWidth: 1,
    fontSize: FONT_SIZES.base,
    paddingHorizontal: INDENTS.low,
    paddingVertical: INDENTS.lowest,
    textAlign: 'center',
    width: 48,
  },
  container: { flex: 1 },
  eyedropperActive: { borderWidth: 2 },
  fileCaption: { fontSize: FONT_SIZES.sm, marginTop: INDENTS.low, textAlign: 'center' },
  header: { paddingTop: 0 },
  hexField: {
    alignItems: 'center',
    borderRadius: RADIUSES.low,
    borderWidth: 1,
    flexDirection: 'row',
    paddingHorizontal: INDENTS.low,
    paddingVertical: INDENTS.lowest,
  },
  hexInput: {
    fontFamily: 'monospace',
    fontSize: FONT_SIZES.base,
    padding: 0,
    width: HEX_INPUT_WIDTH,
  },
  hexPrefix: {
    fontFamily: 'monospace',
    fontSize: FONT_SIZES.base,
  },
  image: { borderRadius: RADIUSES.middle, height: 260, width: '100%' },
  imageWrapper: { borderRadius: RADIUSES.middle, overflow: 'hidden' },
  labelInput: {
    borderRadius: RADIUSES.low,
    borderWidth: 1,
    fontSize: FONT_SIZES.base,
    paddingHorizontal: INDENTS.medium,
    paddingVertical: INDENTS.middle,
  },
  listContent: { padding: INDENTS.medium },
  modalBackdrop: { backgroundColor: 'rgba(0,0,0,0.6)', flex: 1, justifyContent: 'flex-end' },
  modalCard: {
    borderTopLeftRadius: RADIUSES.middle,
    borderTopRightRadius: RADIUSES.middle,
    maxHeight: '70%',
    minWidth: MODAL_MIN_WIDTH,
    padding: INDENTS.medium,
  },
  modalRoot: { flex: 1 },
  sectionCard: {
    borderRadius: RADIUSES.middle,
    marginTop: INDENTS.medium,
    padding: INDENTS.medium,
  },
  sectionTitle: { fontSize: FONT_SIZES.lg, fontWeight: '700', marginBottom: INDENTS.low },
  sectionTitleInline: { marginBottom: 0 },
  sectionTitleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: INDENTS.low,
  },
  swatch: {
    borderRadius: RADIUSES.low,
    borderWidth: 2,
    height: SWATCH_SIZE,
    width: SWATCH_SIZE,
  },
})
