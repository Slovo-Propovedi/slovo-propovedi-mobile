import { StyleSheet } from 'react-native'
import { FONT_SIZES, INDENTS } from 'shared/ui/theme'

const LINE_HEIGHT = FONT_SIZES.base * 1.5
const FADE_WIDTH = 96

export const descriptionStyles = StyleSheet.create({
  collapseButton: {
    alignSelf: 'flex-end',
    paddingHorizontal: INDENTS.medium,
    paddingVertical: INDENTS.lowest,
  },
  container: {
    marginTop: INDENTS.middle,
    position: 'relative',
  },
  expander: {
    alignItems: 'center',
    bottom: 0,
    flexDirection: 'row',
    height: LINE_HEIGHT,
    justifyContent: 'flex-end',
    position: 'absolute',
    right: INDENTS.medium,
    width: FADE_WIDTH,
  },
  measureLayer: {
    left: 0,
    opacity: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  moreButton: {
    height: LINE_HEIGHT,
    justifyContent: 'center',
    paddingLeft: INDENTS.lowest,
  },
  text: {
    fontSize: FONT_SIZES.base,
    lineHeight: LINE_HEIGHT,
    paddingHorizontal: INDENTS.medium,
    textAlign: 'center',
  },
  toggleLabel: {
    fontSize: FONT_SIZES.base,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
})
