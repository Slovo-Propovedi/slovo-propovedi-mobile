import { StyleSheet } from 'react-native'
import { TRACK_LIST_ITEM_SIZES } from 'entities/track-list'
import { FONT_SIZES, INDENTS, RADIUSES } from 'shared/ui/theme'

export const styles = StyleSheet.create({
  artwork: {
    borderRadius: RADIUSES.low,
    height: TRACK_LIST_ITEM_SIZES.albumArtSize,
    marginRight: INDENTS.middle,
    width: TRACK_LIST_ITEM_SIZES.albumArtSize,
  },
  artworkSpacer: {
    marginRight: INDENTS.middle,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    marginHorizontal: INDENTS.middle,
    paddingHorizontal: INDENTS.middle,
    paddingVertical: INDENTS.middle,
  },
  subtitle: {
    fontSize: FONT_SIZES.base,
    marginTop: INDENTS.lowest,
  },
  texts: {
    flex: 1,
    justifyContent: 'center',
    // Keeps rows without artwork (preachers) as tall as artwork rows, matching
    // TracksListItem's album-art-driven height.
    minHeight: TRACK_LIST_ITEM_SIZES.albumArtSize,
  },
  title: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
})
