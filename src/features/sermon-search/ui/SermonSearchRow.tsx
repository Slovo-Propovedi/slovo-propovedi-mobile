import { memo, type ReactElement, useMemo } from 'react'
import { buildHistoryMenuActions } from 'entities/listening-history'
import { useTrackItemCache } from 'entities/offline-cache'
import { useFavoriteSermon } from 'entities/playlist'
import { type AudioPlayerData, type SermonData, toAudioPlayerData } from 'entities/sermon'
import { type MenuActionItem, TracksListItem } from 'entities/track-list'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { isDpadNavigationPlatform, MENU_KEY_PRIORITY } from 'shared/lib/tv'
import { formatScripture } from '../lib/formatScripture'

const ADD_TO_FAVORITES_TEXT = 'Добавить в избранное'
const REMOVE_FROM_FAVORITES_TEXT = 'Убрать из избранного'

export const SermonSearchRow = memo(
  ({
    inHistory = false,
    listFocus,
    menuButtonWrapper,
    onAddToPlaylist,
    onPress,
    onRemoveFromSearchHistory,
    progress,
    rowGutter,
    sermon,
  }: {
    inHistory?: boolean
    listFocus?: ListFocusGate
    menuButtonWrapper?: (button: ReactElement) => ReactElement
    onAddToPlaylist?: (sermon: AudioPlayerData) => void
    onPress: () => void
    onRemoveFromSearchHistory?: () => void
    progress?: number
    rowGutter?: number
    sermon: SermonData
  }) => {
    const audio = toAudioPlayerData(sermon)
    const cacheState = useTrackItemCache(audio?.audioUrl)
    const subtitle = [sermon.artist, formatScripture(sermon)].filter(Boolean).join(' • ')
    const { isFavorite, toggleFavorite } = useFavoriteSermon(sermon)
    // On D-pad platforms the inline heart is not a focus stop (it sits inside a
    // gated row); the same toggle moves into the row menu for remote users.
    const favoriteAction = useMemo<MenuActionItem | undefined>(
      () =>
        isDpadNavigationPlatform()
          ? {
              icon: isFavorite ? 'heart' : 'heart-outline',
              onPress: toggleFavorite,
              text: isFavorite ? REMOVE_FROM_FAVORITES_TEXT : ADD_TO_FAVORITES_TEXT,
            }
          : undefined,
      [isFavorite, toggleFavorite],
    )

    const menuActions = audio
      ? buildHistoryMenuActions({
          inHistory,
          isCompleted: progress === 1,
          onAddToPlaylist,
          onRemoveFromSearchHistory,
          playlist: sermon.playlists?.[0],
          sermon: audio,
        })
      : undefined

    return (
      <TracksListItem
        sermon={sermon}
        onPress={onPress}
        isPlaying={false}
        subtitle={subtitle}
        progress={progress}
        title={sermon.title}
        listFocus={listFocus}
        rowGutter={rowGutter}
        cacheState={cacheState}
        artwork={sermon.artwork}
        menuActions={menuActions}
        audioUrl={audio?.audioUrl}
        renderMenuButton={menuButtonWrapper}
        menuKeyPriority={MENU_KEY_PRIORITY.pageRow}
        leadingMenuActions={favoriteAction === undefined ? undefined : [favoriteAction]}
      />
    )
  },
)
