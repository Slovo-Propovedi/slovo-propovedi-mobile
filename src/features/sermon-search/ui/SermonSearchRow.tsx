import { memo, type ReactElement } from 'react'
import { buildHistoryMenuActions } from 'entities/listening-history'
import { useTrackItemCache } from 'entities/offline-cache'
import { type AudioPlayerData, type SermonData, toAudioPlayerData } from 'entities/sermon'
import { TracksListItem } from 'entities/track-list'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { MENU_KEY_PRIORITY } from 'shared/lib/tv'
import { formatScripture } from '../lib/formatScripture'

export const SermonSearchRow = memo(
  ({
    favoriteButtonWrapper,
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
    favoriteButtonWrapper?: (button: ReactElement) => ReactElement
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
        renderFavoriteButton={favoriteButtonWrapper}
      />
    )
  },
)
