import { StyleSheet } from 'react-native'
import { INDENTS, RADIUSES } from 'shared/ui/theme'

// The user asked for the hero control row to sit slightly taller; 56 → 60 is
// the smallest step that reads as a lift without changing the row rhythm. The
// side glass circles share this exact height so the three controls stay a set.
export const PLAY_PILL_HEIGHT = 60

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
