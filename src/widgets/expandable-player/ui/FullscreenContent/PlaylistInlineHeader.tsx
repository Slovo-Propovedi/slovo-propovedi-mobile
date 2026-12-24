import { memo } from 'react'
import { Text, View } from 'react-native'
import { type PlaylistData } from 'entities/playlist'
import { useTheme } from 'shared/ui/theme'
import { playlistInlineHeaderStyles } from './PlaylistInlineHeader.styles'

const CONTINUATION_TITLE = 'Продолжение'
const PLAYLIST_SUBTITLE_PREFIX = 'Из: '

/**
 * Header of the inline continuation queue: the fixed bold title and a one-line
 * muted playlist-context subtitle truncated with a tail ellipsis. The header
 * hosts no menu and no focus targets; the surrounding sticky band owns the
 * backdrop copy and the pin position.
 * @param root0 - Header props.
 * @param root0.playlist - Queue supplying the subtitle.
 */
export const PlaylistInlineHeader = memo(({ playlist }: { playlist: PlaylistData }) => {
  const { currentTheme } = useTheme()

  return (
    <View style={playlistInlineHeaderStyles.headerRow}>
      <Text
        numberOfLines={1}
        ellipsizeMode='tail'
        accessibilityRole='header'
        style={[playlistInlineHeaderStyles.headerTitle, { color: currentTheme.text }]}
      >
        {CONTINUATION_TITLE}
      </Text>
      <Text
        numberOfLines={1}
        ellipsizeMode='tail'
        style={[playlistInlineHeaderStyles.headerSubtitle, { color: currentTheme.textMuted }]}
      >
        {`${PLAYLIST_SUBTITLE_PREFIX}${playlist.title}`}
      </Text>
    </View>
  )
})
