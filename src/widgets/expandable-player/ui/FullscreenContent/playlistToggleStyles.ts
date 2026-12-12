import { StyleSheet } from 'react-native'
import { PLAYER_CHIP, PLAYER_SIZES, RADIUSES, withAlpha } from 'shared/ui/theme'

// Box of the side controls; the active playlist circle lives inside it so it
// aligns with the repeat toggle beside it.
export const PLAYLIST_TOGGLE_SIZE = 50

// Visible active circle: 3dp of pad per side around the glyph, the same ~31
// diameter as the favorites chips. Painted by an inner View, while the
// IconButton keeps its 48dp touch target.
export const playlistToggleStyles = StyleSheet.create({
  active: {
    backgroundColor: withAlpha(PLAYER_CHIP.white, PLAYER_CHIP.activeAlpha),
    borderRadius: RADIUSES.round,
    height: PLAYER_SIZES.fullscreenSecondaryIconSize + 6,
    width: PLAYER_SIZES.fullscreenSecondaryIconSize + 6,
  },
  chip: {
    alignItems: 'center',
    justifyContent: 'center',
  },
})
