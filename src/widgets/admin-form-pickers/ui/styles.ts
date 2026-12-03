import { StyleSheet } from 'react-native'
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
  coverModalHeader: {
    gap: INDENTS.low,
    paddingBottom: INDENTS.low,
    paddingHorizontal: INDENTS.medium,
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
  libraryActions: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  libraryHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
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
  modeTab: {
    borderBottomWidth: 2,
    paddingBottom: INDENTS.lowest,
    paddingTop: INDENTS.low,
  },
  modeTabLabel: {
    fontSize: FONT_SIZES.base,
    fontWeight: '600',
  },
  modeTabs: {
    flexDirection: 'row',
    gap: INDENTS.medium,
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
