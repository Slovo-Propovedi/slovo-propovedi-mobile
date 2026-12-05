import { StyleSheet } from 'react-native'
import { FONT_SIZES, RADIUSES } from 'shared/ui/theme'
import { SAMPLING_BUTTON_SIZE, SAMPLING_ISLAND_WIDTH, SQUARE_SIZE } from '../lib/samplingGeometry'
import { ZOOM_ISLAND_WIDTH, ZOOM_LABEL_WIDTH } from '../lib/samplingZoom'

export const samplingStyles = StyleSheet.create({
  island: {
    alignItems: 'center',
    flexDirection: 'row',
    height: SAMPLING_BUTTON_SIZE,
    justifyContent: 'space-between',
    width: SAMPLING_ISLAND_WIDTH,
  },
  islandButton: {
    alignItems: 'center',
    height: SAMPLING_BUTTON_SIZE,
    justifyContent: 'center',
    width: SAMPLING_BUTTON_SIZE,
  },
  islandHost: { position: 'absolute' },
  layer: { bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 },
  square: {
    borderRadius: RADIUSES.low,
    borderWidth: 2,
    height: SQUARE_SIZE,
    position: 'absolute',
    width: SQUARE_SIZE,
  },
  zoomIsland: {
    alignItems: 'center',
    flexDirection: 'row',
    height: SAMPLING_BUTTON_SIZE,
    justifyContent: 'space-between',
    width: ZOOM_ISLAND_WIDTH,
  },
  zoomLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  zoomLabelSlot: {
    alignItems: 'center',
    justifyContent: 'center',
    width: ZOOM_LABEL_WIDTH,
  },
})
