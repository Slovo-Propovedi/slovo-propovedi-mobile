import { useMemo } from 'react'
import { useFavoriteSermon } from 'entities/playlist'
import { type MenuActionItem } from 'entities/track-list'
import { type SermonShape } from 'shared/model'

const ADD_TO_FAVORITES_TEXT = 'Добавить в избранное'
const REMOVE_FROM_FAVORITES_TEXT = 'Удалить из избранного'
const FAVORITE_TILE_LABEL = 'Избранное'

/**
 * Builds the playlist row's favorite toggle menu item.
 *
 * Reuses `useFavoriteSermon`, so the toggle keeps the same optimistic snapshot
 * semantics as the former row heart and the fullscreen player.
 * @param sermon - The row's sermon snapshot; `undefined` yields no item.
 * @param onboardingTargetId - Optional tour target id for the first row.
 * @returns The leading menu item, or `undefined` for a snapshot-less row.
 */
export const useFavoriteMenuAction = (
  sermon: SermonShape | undefined,
  onboardingTargetId?: string,
): MenuActionItem | undefined => {
  const { isFavorite, toggleFavorite } = useFavoriteSermon(sermon ?? null)

  return useMemo(() => {
    if (sermon === undefined) return undefined

    return {
      icon: isFavorite ? 'heart' : 'heart-outline',
      onboardingTargetId,
      onPress: toggleFavorite,
      primaryLabel: FAVORITE_TILE_LABEL,
      text: isFavorite ? REMOVE_FROM_FAVORITES_TEXT : ADD_TO_FAVORITES_TEXT,
    }
  }, [isFavorite, onboardingTargetId, sermon, toggleFavorite])
}
