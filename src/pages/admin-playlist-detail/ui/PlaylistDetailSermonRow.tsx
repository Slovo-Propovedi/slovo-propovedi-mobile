import { ListItemBase } from 'entities/list-item'
import { formatSermonReference } from 'entities/sermon'
import { type APITypes } from 'shared/api'
import { type ListFocusGate } from 'shared/lib/list-navigation'

const DRAG_LABEL = 'Переместить проповедь'

// Строка проповеди в детали плейлиста: название, подпись и ручка drag.
// Тап по строке открывает деталь проповеди внутри админки.
export const PlaylistDetailSermonRow = ({
  drag,
  isActive,
  item,
  listFocus,
  onPress,
}: {
  drag: () => void
  isActive: boolean
  item: APITypes.PlaylistSermon
  listFocus?: ListFocusGate
  onPress: () => void
}) => {
  const reference = formatSermonReference({
    book: item.book,
    chapter: item.chapter,
    verse: item.verse,
  })
  const subtitle = [item.artist, reference].filter(Boolean).join(' · ')

  return (
    <ListItemBase
      drag={drag}
      movingTitle
      onPress={onPress}
      variant='surface'
      title={item.title}
      isActive={isActive}
      subtitle={subtitle}
      listFocus={listFocus}
      artwork={item.artwork}
      dragLabel={DRAG_LABEL}
      blurhash={item.cover?.blurhash}
      imageWidth={item.cover?.imageWidth}
      imageHeight={item.cover?.imageHeight}
    />
  )
}
