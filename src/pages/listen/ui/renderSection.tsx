import { type PlaylistData } from 'entities/playlist'
import {
  mapItemsSize,
  mapTransform,
  mapWhereIsTitleLocated,
  type SectionData,
} from 'entities/section'
import { Slider } from 'shared/ui'

export interface RenderSectionProps {
  index: number
  /** The expanded player owns the arrow keys on web. */
  isKeyboardNavigationSuspended: boolean
  navigateToPlaylistList: (sectionId: string) => void
  onItemPress: (playlist: PlaylistData) => void
  section: SectionData
}

export const renderSection = ({
  index,
  isKeyboardNavigationSuspended,
  navigateToPlaylistList,
  onItemPress,
  section,
}: RenderSectionProps) => {
  const playlists = section.playlists ?? []

  return (
    <Slider
      title={section.title}
      dpadSliderIndex={index}
      onPressItem={onItemPress}
      borderRadius={section.borderRadius}
      key={section.id ?? section.title ?? index}
      itemsRows={section.itemsRows ?? undefined}
      itemsSize={mapItemsSize(section.itemsSize)}
      transform={mapTransform(section.transform)}
      isKeyboardNavigationSuspended={isKeyboardNavigationSuspended}
      isDescriptionTitleOnSlideLarge={section.isDescriptionTitleOnSlideLarge}
      whereIsSlideTitleLocated={mapWhereIsTitleLocated(section.whereIsSlideTitleLocated)}
      onPressTitle={() => {
        if (!section.id) {
          console.error('renderSection: section.id is required for navigateToPlaylistList')
          return
        }
        navigateToPlaylistList(section.id)
      }}
      items={playlists.map(item => ({
        artwork: item.artwork,
        blurhash: item.cover?.blurhash,
        data: item,
        description: item.description,
        imageHeight: item.cover?.imageHeight,
        imageWidth: item.cover?.imageWidth,
        title: item.title,
      }))}
    />
  )
}
