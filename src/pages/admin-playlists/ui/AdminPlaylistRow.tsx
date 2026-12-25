import { ListItemBase } from 'entities/list-item'
import { formatRelativeDate } from 'shared/lib/format'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { pluralize } from 'shared/lib/pluralize'
import { AdminPlaylistRowSkeleton } from 'shared/ui'
import { type AdminPlaylistsListItem } from '../lib/playlistListItem'

const metaLabel = (sermons: number, sections: number) =>
  [
    `${sermons} ${pluralize(sermons, ['проповедь', 'проповеди', 'проповедей'])}`,
    `${sections} ${pluralize(sections, ['раздел', 'раздела', 'разделов'])}`,
  ].join(' · ')

// Дополняет подпись датой создания; некорректная дата оставляет подпись как есть.
const withCreatedDate = (subtitle: string, createdAt: string): string => {
  const timestamp = Date.parse(createdAt)

  if (Number.isNaN(timestamp)) return subtitle

  const date = formatRelativeDate(timestamp)

  return subtitle ? `${subtitle} · ${date}` : date
}

// Карточка плейлиста в списке админки: обложка, название, счётчики связей
// и дата создания.
export const AdminPlaylistRow = ({
  item,
  listFocus,
  onPress,
}: {
  item: AdminPlaylistsListItem
  listFocus?: ListFocusGate
  onPress: () => void
}) => (
  <ListItemBase
    movingTitle
    onPress={onPress}
    variant='surface'
    title={item.title}
    listFocus={listFocus}
    artwork={item.artwork}
    blurhash={item.blurhash}
    imageWidth={item.imageWidth}
    imageHeight={item.imageHeight}
    subtitle={withCreatedDate(metaLabel(item.sermonsCount, item.sectionsCount), item.createdAt)}
  />
)

// Скелетон прикреплён к строке как `AdminPlaylistRow.Skeleton` — единый
// источник плейсхолдера для этой сущности.
AdminPlaylistRow.Skeleton = AdminPlaylistRowSkeleton
