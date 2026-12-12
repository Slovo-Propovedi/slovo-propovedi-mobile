import { memo } from 'react'
import { Text, View } from 'react-native'
import { type PlaylistData } from 'entities/playlist'
import { useTheme } from 'shared/ui/theme'
import { type PlaylistMenuSlot } from '../../model/PlaylistMenuSlot'
import { playlistInlineStyles } from './PlaylistInlineView.styles'

/**
 * Header of the inline queue: the playlist title (sheet-style bold) plus the
 * injected playlist menu slot, threaded from the app through the widget. The
 * surrounding sticky cell (`PlaylistInlineStickyBand`) carries the opaque
 * backdrop copy and the morph enter pose; this row only lays out the title and
 * the menu in the theme's text tokens. The band shows the player backdrop, so a
 * fixed white title would depend on the artwork; the theme token keeps it
 * readable on both themes.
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
  }) => {
    const { currentTheme } = useTheme()

    return (
      <View style={playlistInlineStyles.headerRow}>
        <Text style={[playlistInlineStyles.headerTitle, { color: currentTheme.text }]}>
          {playlist.title}
        </Text>
        {PlaylistMenuComponent ? (
          <PlaylistMenuComponent playlist={playlist} iconColor={currentTheme.textMuted} />
        ) : null}
      </View>
    )
  },
)
