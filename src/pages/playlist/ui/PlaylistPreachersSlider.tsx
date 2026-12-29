import { useMemo } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { getPreacherInitials, getPreacherShortName } from 'entities/sermon'
import { type PreacherPressTarget } from 'shared/routing'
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
import { deriveTileTextColor } from '../lib/paletteColors'
import { type FooterSummary } from '../lib/playlistScreenSummary'

const TITLE = 'Проповедники в этом плейлисте'
const TILE_ALPHA = 0.18

type PreacherItem = SliderItemsElement<SliderPreacher>

interface SliderPreacher {
  avatar: null | string
  id?: string
  initials: string
  name: string
  shortName: string
}

type SummaryPreacher = FooterSummary['preachers'][number]

const toSliderPreacher = ({ avatar, id, name }: SummaryPreacher): SliderPreacher => ({
  avatar,
  id,
  initials: getPreacherInitials(name),
  name,
  shortName: getPreacherShortName(name),
})

const buildPreacherTarget = ({ avatar, id, name }: SliderPreacher): PreacherPressTarget =>
  id !== undefined ? { identity: { avatar, id, name }, preacher: id } : { artist: name }

const buildItems = (
  preachers: SummaryPreacher[],
  cardWidth: number,
  primary: string,
  surface: string,
) => {
  const tileColor = withAlpha(primary, TILE_ALPHA)
  const tileTextColor = deriveTileTextColor(primary, TILE_ALPHA, surface)

  return preachers.map(preacher => {
    const item = toSliderPreacher(preacher)
    const artworkIcon =
      item.avatar === null ? (
        <View
          style={[
            styles.avatar,
            {
              backgroundColor: tileColor,
              borderRadius: cardWidth / 2,
              height: cardWidth,
              width: cardWidth,
            },
          ]}
        >
          <Text style={[styles.initials, { color: tileTextColor }]}>{item.initials}</Text>
        </View>
      ) : undefined

    return {
      artwork: item.avatar,
      artworkIcon,
      data: item,
      title: item.shortName,
    }
  })
}

export const PlaylistPreachersSlider = ({
  onPressPreacher,
  onPressTitle,
  preachers,
  textColor,
}: {
  onPressPreacher?: (target: PreacherPressTarget) => void
  onPressTitle?: () => void
  preachers: SummaryPreacher[]
  textColor: string
}) => {
  const { currentTheme } = useTheme()
  const baseWidth = useSliderLayoutBase()
  const cardWidth = getSliderCardLayout(
    SliderItemSize.Small,
    getSliderLayoutViewport(baseWidth),
  ).cardWidth
  const items: PreacherItem[] = useMemo(
    () => buildItems(preachers, cardWidth, currentTheme.primary, currentTheme.surface),
    [cardWidth, currentTheme.primary, currentTheme.surface, preachers],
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
      onPressItem={preacher => onPressPreacher?.(buildPreacherTarget(preacher))}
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
