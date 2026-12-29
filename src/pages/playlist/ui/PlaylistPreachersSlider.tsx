import { useMemo } from 'react'
import { getPreacherInitials, getPreacherShortName } from 'entities/sermon'
import { type PreacherPressTarget } from 'shared/routing'
import {
  AvatarArtwork,
  getSliderCardLayout,
  getSliderLayoutViewport,
  Slider,
  type SliderItemsElement,
  SliderItemSize,
  useSliderLayoutBase,
} from 'shared/ui'
import { FONT_SIZES } from 'shared/ui/theme'
import { type FooterSummary } from '../lib/playlistScreenSummary'

const TITLE = 'Проповедники в этом плейлисте'

type PreacherItem = SliderItemsElement<SliderPreacher>

interface SliderPreacher {
  avatar: null | string
  id?: string
  name: string
  shortName: string
}

type SummaryPreacher = FooterSummary['preachers'][number]

const toSliderPreacher = ({ avatar, id, name }: SummaryPreacher): SliderPreacher => ({
  avatar,
  id,
  name,
  shortName: getPreacherShortName(name),
})

const buildPreacherTarget = ({ avatar, id, name }: SliderPreacher): PreacherPressTarget =>
  id !== undefined ? { identity: { avatar, id, name }, preacher: id } : { artist: name }

const buildItems = (preachers: SummaryPreacher[], cardWidth: number) =>
  preachers.map(preacher => {
    const item = toSliderPreacher(preacher)

    return {
      artwork: null,
      artworkIcon: (
        <AvatarArtwork
          size={cardWidth}
          uri={item.avatar}
          borderRadius={cardWidth / 2}
          label={item.avatar === null ? getPreacherInitials(item.name) : undefined}
        />
      ),
      data: item,
      title: item.shortName,
    }
  })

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
  const baseWidth = useSliderLayoutBase()
  const cardWidth = getSliderCardLayout(
    SliderItemSize.Small,
    getSliderLayoutViewport(baseWidth),
  ).cardWidth
  const items: PreacherItem[] = useMemo(
    () => buildItems(preachers, cardWidth),
    [cardWidth, preachers],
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
