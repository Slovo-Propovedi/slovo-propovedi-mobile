import { getListItemCardArtworkSize, ListItemBase } from 'entities/list-item'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { PlaylistLetterAvatar } from 'shared/ui'
import { useLayoutBaseWidth } from 'shared/ui/layout'
import { INDENTS } from 'shared/ui/theme'
import { type PlaylistListItemData } from '../model'
import { PlaylistListItemSkeleton } from './PlaylistListItemSkeleton'

// The list content has no horizontal padding: the row self-margins to the
// 24dp page gutter together with its own 12dp padding (12 + 12).
const ROW_STYLE = { marginHorizontal: INDENTS.middle }

// Строка плейлиста в списке. Слот обложки обязателен: без artwork/artworkNode он
// схлопывался бы, и высота строки падала. Поэтому при `artwork: null` в тот же
// слот кладётся плитка-буква (`PlaylistLetterAvatar`) стандартного размера
// `getListItemCardArtworkSize()` — каждая строка получает одинаковую высоту.
// `artworkNode` (маркер «Избранные»/«Создать плейлист») имеет приоритет над
// обложкой и фолбэк-плиткой.
export const PlaylistListItem = ({
  item,
  listFocus,
  onPress,
}: {
  item: PlaylistListItemData
  /** Opt-in keyboard focus gate (web): roving tab stop and highlight. */
  listFocus?: ListFocusGate
  onPress: () => void
}) => {
  const baseWidth = useLayoutBaseWidth()

  return (
    <ListItemBase
      onPress={onPress}
      style={ROW_STYLE}
      title={item.title}
      listFocus={listFocus}
      artwork={item.artwork}
      blurhash={item.blurhash}
      subtitle={item.subtitle}
      imageWidth={item.imageWidth}
      imageHeight={item.imageHeight}
      artworkNode={
        item.artworkNode ??
        (item.artwork == null ? (
          <PlaylistLetterAvatar title={item.title} size={getListItemCardArtworkSize(baseWidth)} />
        ) : undefined)
      }
    />
  )
}

// Скелетон прикреплён к строке как `PlaylistListItem.Skeleton` — единый
// источник плейсхолдера строки списка плейлистов.
PlaylistListItem.Skeleton = PlaylistListItemSkeleton
