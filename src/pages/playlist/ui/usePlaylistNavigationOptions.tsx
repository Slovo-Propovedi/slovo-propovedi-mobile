import { useNavigation } from 'expo-router'
import { useEffect } from 'react'
import { type PlaylistData } from 'entities/playlist'
import { formatSermonReference, type SermonData } from 'entities/sermon'
import { type PlaylistCacheStatus } from '../lib/usePlaylistCacheStatus'
import { PlaylistActionsIsland } from './PlaylistActionsIsland'
import { PlaylistBackIsland } from './PlaylistBackIsland'

export type TracksListData = ReturnType<typeof buildTracksListData>

export const buildTracksListData = (
  list: SermonData[],
  playlistArtwork: null | string,
  playlistCover: null | PlaylistData['cover'] | undefined,
) =>
  list.map(sermon => {
    // The placeholder follows the artwork shown: the sermon cover when the
    // sermon has its own artwork, otherwise the playlist cover fallback.
    const cover = sermon.artwork ? sermon.cover : playlistCover

    return {
      artwork: sermon.artwork ?? playlistArtwork,
      audioUrl: sermon.audioUrl,
      blurhash: cover?.blurhash ?? null,
      id: sermon.id,
      imageHeight: cover?.imageHeight,
      imageWidth: cover?.imageWidth,
      sermon,
      subtitle: formatSermonReference({
        book: sermon.book,
        chapter: sermon.chapter,
        verse: sermon.verse,
      }),
      title: sermon.title,
    }
  })

export const usePlaylistNavigationOptions = ({
  cacheStatus,
  isLight,
  onAddAllToPlaylist,
  playlist,
  title,
  tracksListData,
}: {
  cacheStatus: PlaylistCacheStatus
  isLight: boolean
  onAddAllToPlaylist: (playlist: PlaylistData) => void
  playlist: PlaylistData
  title: string
  tracksListData: TracksListData
}) => {
  const navigation = useNavigation()

  useEffect(() => {
    navigation.setOptions({
      headerLeft: () => <PlaylistBackIsland isLight={isLight} />,
      headerRight: () => (
        <PlaylistActionsIsland
          isLight={isLight}
          playlist={playlist}
          playlistTitle={title}
          cacheStatus={cacheStatus}
          tracksData={tracksListData}
          onAddAllToPlaylist={onAddAllToPlaylist}
        />
      ),
    })

    return () => {
      navigation.setOptions({ headerLeft: undefined, headerRight: undefined })
    }
  }, [navigation, title, tracksListData, isLight, playlist, cacheStatus, onAddAllToPlaylist])
}
