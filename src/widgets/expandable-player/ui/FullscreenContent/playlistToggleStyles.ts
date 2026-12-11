import { StyleSheet } from 'react-native'
import { getGlassFill } from 'shared/ui/glass/glass'
import { RADIUSES } from 'shared/ui/theme'

// Box of the side controls; the active playlist circle reuses it so it aligns
// with the repeat toggle beside it.
export const PLAYLIST_TOGGLE_SIZE = 50

// Active playlist toggle in list mode: the same translucent light glass fill
// the control pills use, rendered as a circle. The player backdrop is always
// dark, so it takes the light glass variant regardless of the app theme.
export const playlistToggleStyles = StyleSheet.create({
  active: {
    backgroundColor: getGlassFill(true),
    borderRadius: RADIUSES.round,
    height: PLAYLIST_TOGGLE_SIZE,
    width: PLAYLIST_TOGGLE_SIZE,
  },
})
