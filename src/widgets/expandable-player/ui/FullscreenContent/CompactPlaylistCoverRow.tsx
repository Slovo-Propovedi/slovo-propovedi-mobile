import { memo } from 'react'
import { View } from 'react-native'
import { MIN_TOUCH_TARGET } from 'shared/ui/theme'
import { FAVORITE_CLUSTER_WIDTH } from './favoriteButtonStyles'
import { playlistInlineStyles } from './PlaylistInlineView.styles'

/**
 * Compact header of the inline queue: layout placeholder cells for the artwork
 * square, the title/subtitle block and the favorite cluster. The persistent
 * cover, title and favorites layers paint those pixels and fly into these
 * slots during the queue morph; the placeholder keeps the row geometry.
 */
export const CompactPlaylistCoverRow = memo(() => (
  <View style={playlistInlineStyles.compactRow}>
    <View style={playlistInlineStyles.compactArtwork} />
    <View style={playlistInlineStyles.compactTextContainer} />
    <View style={[playlistInlineStyles.compactFavorites, favoritesSlot]} />
  </View>
))

const favoritesSlot = {
  height: MIN_TOUCH_TARGET,
  width: FAVORITE_CLUSTER_WIDTH,
} as const
