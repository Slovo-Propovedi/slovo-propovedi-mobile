import { StyleSheet } from 'react-native'
import { MODAL_MIN_WIDTH } from 'shared/ui/modal.styles'
import { COLORS, FONT_SIZES, INDENTS, RADIUSES } from 'shared/ui/theme'

export const styles = StyleSheet.create({
  coverCaption: {
    fontSize: FONT_SIZES.sm,
    lineHeight: 16,
    marginTop: INDENTS.lowest,
  },
  coverCell: {
    width: '31%',
  },
  coverPreview: {
    borderRadius: RADIUSES.low,
    height: 140,
    marginBottom: INDENTS.medium,
    width: '100%',
  },
  // Иконки загрузки/библиотеки внутри строки URL-поля, справа от карандаша.
  fieldActions: {
    flexDirection: 'row',
    gap: INDENTS.lowest,
  },
  gridImage: {
    aspectRatio: 1,
    borderRadius: RADIUSES.low,
    overflow: 'hidden',
    width: '100%',
  },
  gridRowSeparator: {
    height: INDENTS.low,
  },
  hint: {
    fontSize: FONT_SIZES.sm,
    marginTop: INDENTS.low,
  },
  libraryHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    minWidth: MODAL_MIN_WIDTH,
    paddingLeft: INDENTS.medium,
    paddingRight: INDENTS.low,
  },
  libraryItem: {
    borderRadius: RADIUSES.low,
    borderWidth: 1,
    paddingHorizontal: INDENTS.medium,
    paddingVertical: INDENTS.middle,
  },
  libraryList: {
    flexGrow: 0,
    padding: INDENTS.medium,
  },
  libraryRow: {
    gap: INDENTS.low,
  },
  modalTitle: {
    flex: 1,
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    paddingVertical: INDENTS.medium,
  },
  progressFill: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUSES.low,
    height: '100%',
  },
  progressTrack: {
    borderRadius: RADIUSES.low,
    height: 6,
    marginTop: INDENTS.low,
    overflow: 'hidden',
    width: '100%',
  },
  removeOverlay: {
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    borderRadius: RADIUSES.round,
    position: 'absolute',
    right: INDENTS.low,
    top: INDENTS.low,
  },
  searchHeader: {
    paddingBottom: INDENTS.low,
    paddingHorizontal: INDENTS.medium,
  },
  searchInput: {
    borderRadius: RADIUSES.low,
    borderWidth: 1,
    fontSize: FONT_SIZES.base,
    paddingHorizontal: INDENTS.medium,
    paddingVertical: INDENTS.middle,
  },
  state: {
    alignItems: 'center',
    paddingVertical: INDENTS.medium,
  },
})
