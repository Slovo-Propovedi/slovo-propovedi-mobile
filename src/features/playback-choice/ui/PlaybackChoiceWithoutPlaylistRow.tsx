import { StyleSheet, Text } from 'react-native'
import { TRACK_LIST_ITEM_SIZES } from 'entities/track-list'
import { PlaylistOffAvatar } from 'shared/ui'
import { PressableButton } from 'shared/ui/pressable-button'
import { FONT_SIZES, INDENTS, useTheme } from 'shared/ui/theme'

const TEXT = 'Слушать без плейлиста'

/**
 * First row of the chooser: plays the sermon without a playlist context. Carries
 * the same artwork slot as the playlist rows so the list keeps one row height.
 * @param root0 - Row props.
 * @param root0.onPress - Play without a playlist.
 */
export const PlaybackChoiceWithoutPlaylistRow = ({ onPress }: { onPress: () => void }) => {
  const { currentTheme } = useTheme()

  return (
    <PressableButton onPress={onPress} style={styles.row}>
      <PlaylistOffAvatar size={TRACK_LIST_ITEM_SIZES.albumArtSize} />
      <Text numberOfLines={1} style={[styles.title, { color: currentTheme.text }]}>
        {TEXT}
      </Text>
    </PressableButton>
  )
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: INDENTS.medium,
    paddingVertical: INDENTS.middle,
  },
  title: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
})
