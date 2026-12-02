import { useNavigation } from 'expo-router'
import { useEffect } from 'react'
import { type PlaylistData } from 'entities/playlist'
import { formatSermonReference, type SermonData } from 'entities/sermon'
import { PlaylistActionsIsland } from './PlaylistActionsIsland'
import { PlaylistBackIsland } from './PlaylistBackIsland'

export type TracksListData = ReturnType<typeof buildTracksListData>

export const buildTracksListData = (list: SermonData[], playlistArtwork: null | string) =>
  list.map(sermon => ({
    artwork: sermon.artwork ?? playlistArtwork,
    audioUrl: sermon.audioUrl,
    id: sermon.id,
    sermon,
    subtitle: formatSermonReference({
      book: sermon.book,
      chapter: sermon.chapter,
      verse: sermon.verse,
    }),
    title: sermon.title,
  }))

export const usePlaylistNavigationOptions = ({
  isLight,
  onAddAllToPlaylist,
  playlist,
  title,
  tracksListData,
}: {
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
          tracksData={tracksListData}
          onAddAllToPlaylist={onAddAllToPlaylist}
        />
      ),
    })

    return () => {
      navigation.setOptions({ headerLeft: undefined, headerRight: undefined })
    }
  }, [navigation, title, tracksListData, isLight, playlist, onAddAllToPlaylist])
}
