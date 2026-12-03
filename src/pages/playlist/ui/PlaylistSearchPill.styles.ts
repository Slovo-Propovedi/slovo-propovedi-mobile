import { StyleSheet } from 'react-native'
import { FONT_SIZES, INDENTS, RADIUSES } from 'shared/ui/theme'
import { SEARCH_PILL_HEIGHT } from '../lib/searchPillStretch'

export const styles = StyleSheet.create({
  content: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: INDENTS.lowest,
    height: SEARCH_PILL_HEIGHT,
    paddingLeft: INDENTS.middle,
  },
  field: {
    height: '100%',
    overflow: 'hidden',
  },
  input: {
    borderRadius: RADIUSES.middle,
    flex: 1,
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    lineHeight: FONT_SIZES.lg + INDENTS.lowest,
    minWidth: 0,
    paddingHorizontal: INDENTS.lowest,
    paddingVertical: 0,
    textAlignVertical: 'center',
  },
  webInputOutline: {
    outlineColor: 'transparent',
    outlineWidth: 0,
  },
})
