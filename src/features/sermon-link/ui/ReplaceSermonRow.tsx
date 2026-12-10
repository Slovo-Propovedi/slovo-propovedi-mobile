import { StyleSheet, Text, View } from 'react-native'
import { CoverImage } from 'shared/ui'
import { FONT_SIZES, INDENTS, RADIUSES, useTheme } from 'shared/ui/theme'

const ARTWORK_SIZE = 44

/**
 * Non-interactive sermon card inside the replace dialog: cover, title, artist.
 * Both cards share one geometry so the current and the new sermon read as a
 * single before/after pair.
 * @param root0 - Card props.
 * @param root0.artist - Sermon author.
 * @param root0.artwork - Cover URL, `null` renders the theme placeholder.
 * @param root0.title - Sermon title.
 */
export const ReplaceSermonRow = ({
  artist,
  artwork,
  title,
}: {
  artist: string
  artwork: null | string
  title: string
}) => {
  const { currentTheme } = useTheme()

  return (
    <View style={styles.row}>
      <CoverImage uri={artwork} aspectRatio={1} style={styles.artwork} />
      <View style={styles.textColumn}>
        <Text numberOfLines={1} style={[styles.title, { color: currentTheme.text }]}>
          {title}
        </Text>
        <Text numberOfLines={1} style={[styles.artist, { color: currentTheme.textMuted }]}>
          {artist}
        </Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  artist: {
    fontSize: FONT_SIZES.sm,
  },
  artwork: {
    borderRadius: RADIUSES.low,
    height: ARTWORK_SIZE,
    width: ARTWORK_SIZE,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: INDENTS.medium,
    paddingHorizontal: INDENTS.high,
    paddingVertical: INDENTS.low,
  },
  textColumn: {
    flex: 1,
    gap: INDENTS.lowest,
  },
  title: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
})
