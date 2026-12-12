import { memo } from 'react'
import { Text, type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle } from 'react-native-reanimated'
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
 * injected playlist menu slot, threaded from the app through the widget. It
 * enters the morph with the queue's shared slide, so the title and the list
 * land together.
 * @param root0 - Header props.
 * @param root0.playlist - Queue supplying the title.
 * @param root0.playlistMenuComponent - Injected header menu (e.g. PlaylistSheetMenu).
 * @param root0.style - Morph enter pose (opacity plus shared slide).
 */
export const PlaylistInlineHeader = memo(
  ({
    playlist,
    playlistMenuComponent: PlaylistMenuComponent,
    style,
  }: {
    playlist: PlaylistData
    playlistMenuComponent?: PlaylistMenuSlot
    style?: AnimatedStyle<ViewStyle>
  }) => (
    <Animated.View style={[playlistInlineStyles.headerRow, style]}>
      <Text style={playlistInlineStyles.headerTitle}>{playlist.title}</Text>
      {PlaylistMenuComponent ? (
        <PlaylistMenuComponent playlist={playlist} iconColor={MENU_ICON_COLOR} />
      ) : null}
    </Animated.View>
  ),
)
