import { hyphenateMenuTileLabel, type MenuPrimaryAction } from 'shared/ui/menu'

const ADD_TILE_LABEL = hyphenateMenuTileLabel('Добавить')
const FAVORITE_TILE_LABEL = hyphenateMenuTileLabel('Избранное')
const SHARE_TILE_LABEL = hyphenateMenuTileLabel('Поделиться')

/**
 * Primary grid of the player menu: add-to-playlist, favorite and share, in
 * that order; tiles without a wired handler are omitted.
 * @param input - Tile handlers and the favorite flag driving the heart glyph.
 * @param input.isFavorite - Sermon already sits in «Избранное».
 * @param input.onAddToPlaylist - Opens the add-to-playlist picker.
 * @param input.onShare - Opens the share modal.
 * @param input.onToggleFavorite - Toggles the favorite playlist membership.
 * @returns Tile actions for `MenuPrimaryGrid`.
 */
export const buildPlayerMenuPrimaryActions = ({
  isFavorite,
  onAddToPlaylist,
  onShare,
  onToggleFavorite,
}: {
  isFavorite?: boolean
  onAddToPlaylist?: () => void
  onShare: () => void
  onToggleFavorite?: () => void
}): MenuPrimaryAction[] => {
  const actions: MenuPrimaryAction[] = []
  if (onAddToPlaylist)
    actions.push({ icon: 'add-circle', label: ADD_TILE_LABEL, onPress: onAddToPlaylist })
  if (onToggleFavorite)
    actions.push({
      icon: isFavorite ? 'heart' : 'heart-outline',
      label: FAVORITE_TILE_LABEL,
      onPress: onToggleFavorite,
    })
  actions.push({ icon: 'share-outline', label: SHARE_TILE_LABEL, onPress: onShare })
  return actions
}
