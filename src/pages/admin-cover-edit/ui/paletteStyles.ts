import { StyleSheet } from 'react-native'
import { FONT_SIZES, INDENTS, MIN_TOUCH_TARGET, RADIUSES } from 'shared/ui/theme'

export const PALETTE_WHEEL_SIZE = 220
export const BRIGHTNESS_TRACK_HEIGHT = 28
export const SLIDER_THUMB_SIZE = 24
export const WHEEL_THUMB_SIZE = 22

export const paletteStyles = StyleSheet.create({
  body: { gap: INDENTS.medium },
  brightnessTrack: {
    borderRadius: RADIUSES.round,
    height: BRIGHTNESS_TRACK_HEIGHT,
    overflow: 'hidden',
  },
  brightnessWrap: { height: BRIGHTNESS_TRACK_HEIGHT, justifyContent: 'center' },
  doneButton: {
    alignItems: 'center',
    borderRadius: RADIUSES.low,
    justifyContent: 'center',
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: INDENTS.medium,
  },
  doneLabel: { fontSize: FONT_SIZES.base, fontWeight: '700' },
  hexText: { fontFamily: 'monospace', fontSize: FONT_SIZES.md },
  preview: { borderRadius: RADIUSES.low, borderWidth: 2, height: 48, width: 48 },
  previewRow: { alignItems: 'center', flexDirection: 'row', gap: INDENTS.medium },
  sliderThumb: {
    borderColor: '#ffffff',
    borderRadius: RADIUSES.round,
    borderWidth: 2,
    height: SLIDER_THUMB_SIZE,
    position: 'absolute',
    width: SLIDER_THUMB_SIZE,
  },
  wheel: { alignSelf: 'center', height: PALETTE_WHEEL_SIZE, width: PALETTE_WHEEL_SIZE },
  wheelThumb: {
    borderColor: '#ffffff',
    borderRadius: RADIUSES.round,
    borderWidth: 2,
    height: WHEEL_THUMB_SIZE,
    position: 'absolute',
    width: WHEEL_THUMB_SIZE,
  },
})
