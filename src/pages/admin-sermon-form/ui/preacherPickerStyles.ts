import { StyleSheet } from 'react-native'
import { FONT_SIZES, INDENTS, RADIUSES } from 'shared/ui/theme'

export const pickerStyles = StyleSheet.create({
  avatar: {
    borderRadius: RADIUSES.round,
    height: 36,
    width: 36,
  },
  checkbox: {
    borderRadius: RADIUSES.low,
    height: 22,
    width: 22,
  },
  hint: {
    fontSize: FONT_SIZES.sm,
    marginTop: INDENTS.low,
  },
  list: {
    marginTop: INDENTS.low,
  },
  loadMore: {
    alignItems: 'center',
    borderRadius: RADIUSES.low,
    justifyContent: 'center',
    marginTop: INDENTS.low,
    paddingVertical: INDENTS.medium,
  },
  loadMoreText: {
    fontSize: FONT_SIZES.base,
    fontWeight: '600',
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: INDENTS.medium,
    paddingVertical: INDENTS.low,
  },
  rowBody: {
    flex: 1,
  },
  rowTitle: {
    fontSize: FONT_SIZES.base,
    fontWeight: '500',
  },
  searchInput: {
    borderRadius: RADIUSES.low,
    borderWidth: 1,
    fontSize: FONT_SIZES.base,
    paddingHorizontal: INDENTS.medium,
    paddingVertical: INDENTS.middle,
  },
  selectedList: {
    gap: INDENTS.low,
    marginBottom: INDENTS.medium,
  },
  selectedName: {
    flex: 1,
    fontSize: FONT_SIZES.base,
    fontWeight: '500',
  },
  selectedRow: {
    alignItems: 'center',
    borderRadius: RADIUSES.low,
    flexDirection: 'row',
    gap: INDENTS.medium,
    paddingHorizontal: INDENTS.medium,
    paddingVertical: INDENTS.low,
  },
  state: {
    alignItems: 'center',
    paddingVertical: INDENTS.medium,
  },
})
