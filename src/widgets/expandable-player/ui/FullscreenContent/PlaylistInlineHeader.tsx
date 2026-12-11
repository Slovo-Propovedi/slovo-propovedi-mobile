import { memo } from 'react'
import { Text, View } from 'react-native'
import { type PlaylistData } from 'entities/playlist'
import { type PlaylistMenuSlot } from '../PlaylistBottomSheet/PlaylistBottomSheet'
import { playlistInlineStyles } from './PlaylistInlineView.styles'

/**
 * Header of the inline queue: the playlist title (sheet-style bold) plus the
 * injected playlist menu slot, threaded from the app through the widget.
 * @param root0 - Header props.
 * @param root0.playlist - Queue supplying the title.
 * @param root0.playlistMenuComponent - Injected header menu (e.g. PlaylistSheetMenu).
 */
export const PlaylistInlineHeader = memo(
  ({
    playlist,
    playlistMenuComponent: PlaylistMenuComponent,
  }: {
    playlist: PlaylistData
    playlistMenuComponent?: PlaylistMenuSlot
  }) => (
    <View style={playlistInlineStyles.headerRow}>
      <Text style={playlistInlineStyles.headerTitle}>{playlist.title}</Text>
      {PlaylistMenuComponent ? <PlaylistMenuComponent playlist={playlist} /> : null}
    </View>
  ),
)
