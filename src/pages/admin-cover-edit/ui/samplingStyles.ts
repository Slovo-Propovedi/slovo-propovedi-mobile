import { StyleSheet } from 'react-native'
import { RADIUSES } from 'shared/ui/theme'
import { CHECKMARK_SIZE, SQUARE_SIZE } from '../lib/samplingGeometry'

export const samplingStyles = StyleSheet.create({
  confirmButton: {
    alignItems: 'center',
    borderRadius: RADIUSES.round,
    height: CHECKMARK_SIZE,
    justifyContent: 'center',
    overflow: 'hidden',
    width: CHECKMARK_SIZE,
  },
  confirmHost: { position: 'absolute' },
  layer: { bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 },
  square: {
    borderRadius: RADIUSES.low,
    borderWidth: 2,
    height: SQUARE_SIZE,
    position: 'absolute',
    width: SQUARE_SIZE,
  },
})
