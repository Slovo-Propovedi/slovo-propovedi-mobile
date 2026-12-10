import { Entypo } from '@expo/vector-icons'
import { StyleSheet, View } from 'react-native'
import { PLAYLIST_MARKER_ICON_SIZE_RATIO } from '../PlaylistLetterAvatar'
import { RADIUSES, useTheme } from '../theme'

const LIST_ICON = 'list'
const STRIKE_TEST_ID = 'playlist-off-avatar-strike'
// The strike spans the tile diagonal; the tile clips the overhang.
const STRIKE_SPAN_RATIO = 1.42
// Scaled with the icon ratio so the bar keeps the same weight against the glyph.
const STRIKE_THICKNESS_RATIO = 1 / 16

/**
 * Квадратная плитка-маркер «без плейлиста»: размер как у `PlaylistLetterAvatar`,
 * фон тематический `surface`, иконка списка крупнее буквы
 * (`PLAYLIST_MARKER_ICON_SIZE_RATIO`) в приглушённом цвете и диагональная
 * перечёркивающая линия — строки пикеров получают одинаковый слот обложки на
 * всех вариантах.
 * @param root0 - Пропсы плитки.
 * @param root0.size - Сторона квадрата в пикселях.
 */
export const PlaylistOffAvatar = ({ size }: { size: number }) => {
  const { currentTheme } = useTheme()
  const strikeThickness = Math.max(1, Math.round(size * STRIKE_THICKNESS_RATIO))

  return (
    <View
      style={[
        styles.tile,
        {
          backgroundColor: currentTheme.surface,
          borderRadius: RADIUSES.low,
          height: size,
          width: size,
        },
      ]}
    >
      <Entypo
        name={LIST_ICON}
        color={currentTheme.textMuted}
        size={size * PLAYLIST_MARKER_ICON_SIZE_RATIO}
      />
      <View pointerEvents='none' style={styles.strikeContainer}>
        <View
          testID={STRIKE_TEST_ID}
          style={[
            styles.strike,
            {
              backgroundColor: currentTheme.textMuted,
              height: strikeThickness,
              width: size * STRIKE_SPAN_RATIO,
            },
          ]}
        />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  strike: {
    transform: [{ rotate: '-45deg' }],
  },
  strikeContainer: {
    alignItems: 'center',
    bottom: 0,
    justifyContent: 'center',
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
})
