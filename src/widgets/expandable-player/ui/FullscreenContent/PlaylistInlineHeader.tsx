import { memo } from 'react'
import { Text, View } from 'react-native'
import { type PlaylistData } from 'entities/playlist'
import { COLORS, PLAYER_ICON_ALPHA, withAlpha } from 'shared/ui/theme'
import { type PlaylistMenuSlot } from '../../model/PlaylistMenuSlot'
import { playlistInlineStyles } from './PlaylistInlineView.styles'

// The trigger sits on the dark player backdrop next to the white playlist
// title, so it takes the player's translucent white instead of the page menu's
// muted theme tint (which the shared component still defaults to elsewhere).
const MENU_ICON_COLOR = withAlpha(COLORS.white, PLAYER_ICON_ALPHA)

/**
 * Header of the inline queue: the playlist title (sheet-style bold) plus the
 * injected playlist menu slot, threaded from the app through the widget. The
 * surrounding view owns the sticky cell's opaque background and the morph enter
 * pose, so this row only lays out the title and the menu.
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
      {PlaylistMenuComponent ? (
        <PlaylistMenuComponent playlist={playlist} iconColor={MENU_ICON_COLOR} />
      ) : null}
    </View>
  ),
)
