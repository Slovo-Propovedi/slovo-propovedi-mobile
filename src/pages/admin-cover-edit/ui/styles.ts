import { StyleSheet } from 'react-native'
import { FONT_SIZES, INDENTS, MIN_TOUCH_TARGET, RADIUSES } from 'shared/ui/theme'

const SWATCH_SIZE = 36
const HEX_INPUT_WIDTH = 104

export const styles = StyleSheet.create({
  buttonRow: { flexDirection: 'row', gap: INDENTS.low, marginTop: INDENTS.medium },
  centered: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  changeButton: {
    alignItems: 'center',
    borderRadius: RADIUSES.low,
    borderWidth: 1,
    flexDirection: 'row',
    gap: INDENTS.low,
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: INDENTS.medium,
  },
  changeLabel: { fontSize: FONT_SIZES.base, fontWeight: '600' },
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
  eyedropperButton: {
    alignItems: 'center',
    borderRadius: RADIUSES.low,
    height: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    width: MIN_TOUCH_TARGET,
  },
  fileCaption: { fontSize: FONT_SIZES.sm, marginTop: INDENTS.low, textAlign: 'center' },
  hexInput: {
    borderRadius: RADIUSES.low,
    borderWidth: 1,
    fontFamily: 'monospace',
    fontSize: FONT_SIZES.base,
    paddingHorizontal: INDENTS.low,
    paddingVertical: INDENTS.lowest,
    width: HEX_INPUT_WIDTH,
  },
  hexText: {
    fontFamily: 'monospace',
    fontSize: FONT_SIZES.base,
    paddingVertical: INDENTS.lowest,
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
    padding: INDENTS.medium,
  },
  modalTitle: { fontSize: FONT_SIZES.lg, fontWeight: '700', marginBottom: INDENTS.medium },
  primaryButton: {
    alignItems: 'center',
    borderRadius: RADIUSES.low,
    justifyContent: 'center',
    marginTop: INDENTS.medium,
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: INDENTS.medium,
  },
  primaryButtonText: { fontSize: FONT_SIZES.base, fontWeight: '700' },
  sectionCard: {
    borderRadius: RADIUSES.middle,
    marginTop: INDENTS.medium,
    padding: INDENTS.medium,
  },
  sectionTitle: { fontSize: FONT_SIZES.lg, fontWeight: '700', marginBottom: INDENTS.low },
  swatch: {
    borderRadius: RADIUSES.low,
    borderWidth: 2,
    height: SWATCH_SIZE,
    width: SWATCH_SIZE,
  },
})
