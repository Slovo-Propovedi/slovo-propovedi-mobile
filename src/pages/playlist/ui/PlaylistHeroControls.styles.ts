import { StyleSheet } from 'react-native'
import { INDENTS, RADIUSES } from 'shared/ui/theme'

const PLAY_PILL_HEIGHT = 56

export const heroControlsStyles = StyleSheet.create({
  playPill: {
    alignItems: 'center',
    borderRadius: RADIUSES.round,
    height: PLAY_PILL_HEIGHT,
    justifyContent: 'center',
  },
  playPillDisabled: {
    opacity: 0.4,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: INDENTS.middle,
    justifyContent: 'center',
    marginTop: INDENTS.middle,
    paddingHorizontal: INDENTS.medium,
  },
})
