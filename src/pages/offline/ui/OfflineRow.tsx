import { useAtom } from '@reatom/npm-react'
import { memo, useCallback, useMemo } from 'react'
import { type OfflineSermonItem } from 'features/offline-sermons'
import { useHistoryProgress } from 'entities/listening-history'
import { useTrackItemCache } from 'entities/offline-cache'
import { currentAudioAtom } from 'entities/player'
import { type SermonData } from 'entities/sermon'
import { type MenuActionItem, TracksListItem } from 'entities/track-list'
import { type ListFocusGate } from 'shared/lib/list-navigation'

const ADD_TO_PLAYLIST_TEXT = 'Добавить в плейлист'
const ADD_TO_PLAYLIST_TILE_LABEL = 'Добавить'

export const OfflineRow = memo(
  ({
    isPlaying,
    item,
    listFocus,
    onAddToPlaylist,
    onPress,
  }: {
    isPlaying: boolean
    item: OfflineSermonItem
    listFocus?: ListFocusGate
    onAddToPlaylist?: (sermon: SermonData) => void
    onPress: (item: OfflineSermonItem) => void
  }) => {
    const [currentAudio] = useAtom(currentAudioAtom)
    const isCurrentAudio = currentAudio?.id === item.sermon.id
    const storedProgress = useHistoryProgress(item.sermon.id)
    const cacheState = useTrackItemCache(item.sermon.audioUrl)

    const handlePress = useCallback(() => onPress(item), [item, onPress])

    const menuActions = useMemo<MenuActionItem[] | undefined>(() => {
      if (!onAddToPlaylist) return undefined
      return [
        {
          icon: 'add-circle',
          onPress: () => onAddToPlaylist(item.sermon),
          primaryLabel: ADD_TO_PLAYLIST_TILE_LABEL,
          section: 'playlist',
          text: ADD_TO_PLAYLIST_TEXT,
        },
      ]
    }, [item.sermon, onAddToPlaylist])

    return (
      <TracksListItem
        sermon={item.sermon}
        listFocus={listFocus}
        onPress={handlePress}
        cacheState={cacheState}
        title={item.sermon.title}
        progress={storedProgress}
        menuActions={menuActions}
        isPlaying={isCurrentAudio}
        artwork={item.sermon.artwork}
        subtitle={item.playlist.title}
        audioUrl={item.sermon.audioUrl}
        isAudioPlaying={isCurrentAudio && isPlaying}
      />
    )
  },
)
