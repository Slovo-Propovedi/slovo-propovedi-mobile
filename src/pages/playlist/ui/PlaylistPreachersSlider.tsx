import { useMemo } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { type SermonData } from 'entities/sermon'
import {
  getSliderCardLayout,
  getSliderLayoutViewport,
  Slider,
  type SliderItemsElement,
  SliderItemSize,
  useSliderLayoutBase,
} from 'shared/ui'
import { FONT_SIZES, useTheme } from 'shared/ui/theme'
import { withAlpha } from 'shared/ui/theme/withAlpha'
import { getPlaylistPreachers, type PlaylistPreacher } from '../lib/playlistPreachers'

const TITLE = 'Проповедники в этом плейлисте'

type PreacherItem = SliderItemsElement<PlaylistPreacher>

const buildItems = (
  preachers: PlaylistPreacher[],
  cardWidth: number,
  avatarColor: string,
  textColor: string,
) =>
  preachers.map(preacher => ({
    artwork: null,
    artworkIcon: (
      <View
        style={[
          styles.avatar,
          {
            backgroundColor: withAlpha(avatarColor, 0.18),
            borderRadius: cardWidth / 2,
            height: cardWidth,
            width: cardWidth,
          },
        ]}
      >
        <Text style={[styles.initials, { color: textColor }]}>{preacher.initials}</Text>
      </View>
    ),
    data: preacher,
    title: preacher.shortName,
  }))

export const PlaylistPreachersSlider = ({
  onPressPreacher,
  onPressTitle,
  sermons,
  textColor,
}: {
  onPressPreacher?: (artist: string) => void
  onPressTitle?: () => void
  sermons: SermonData[]
  textColor: string
}) => {
  const { currentTheme } = useTheme()
  const baseWidth = useSliderLayoutBase()
  const cardWidth = getSliderCardLayout(
    SliderItemSize.Small,
    getSliderLayoutViewport(baseWidth),
  ).cardWidth
  const preachers = useMemo(() => getPlaylistPreachers(sermons), [sermons])
  const items: PreacherItem[] = useMemo(
    () => buildItems(preachers, cardWidth, currentTheme.primary, textColor),
    [cardWidth, currentTheme.primary, preachers, textColor],
  )

  if (items.length === 0) return null

  return (
    <Slider
      items={items}
      title={TITLE}
      titleTextAlign='left'
      textColor={textColor}
      onPressTitle={onPressTitle}
      borderRadius={cardWidth / 2}
      titleFontSize={FONT_SIZES.h3}
      onPressItem={data => onPressPreacher?.(data.artist)}
    />
  )
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    fontSize: FONT_SIZES.h2,
    fontWeight: '600',
  },
})
