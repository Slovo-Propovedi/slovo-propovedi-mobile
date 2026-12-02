import { useNavigation } from 'expo-router'
import { useEffect } from 'react'
import { type ColorValue } from 'react-native'
import { type PlaylistData } from 'entities/playlist'
import { formatSermonReference, type SermonData } from 'entities/sermon'
import { type ArtworkPaletteColors } from '../lib/paletteColors'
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
  headerIconColor,
  isLight,
  onAddAllToPlaylist,
  paletteColors,
  playlist,
  title,
  tracksListData,
}: {
  headerIconColor: ColorValue
  isLight: boolean
  onAddAllToPlaylist: (playlist: PlaylistData) => void
  paletteColors: ArtworkPaletteColors | null
  playlist: PlaylistData
  title: string
  tracksListData: TracksListData
}) => {
  const navigation = useNavigation()

  useEffect(() => {
    navigation.setOptions({
      headerLeft: () => (
        <PlaylistBackIsland
          isLight={isLight}
          iconColor={headerIconColor}
          paletteColors={paletteColors}
        />
      ),
      headerRight: () => (
        <PlaylistActionsIsland
          isLight={isLight}
          playlist={playlist}
          playlistTitle={title}
          iconColor={headerIconColor}
          tracksData={tracksListData}
          paletteColors={paletteColors}
          onAddAllToPlaylist={onAddAllToPlaylist}
        />
      ),
    })

    return () => {
      navigation.setOptions({ headerLeft: undefined, headerRight: undefined })
    }
  }, [
    navigation,
    title,
    tracksListData,
    headerIconColor,
    paletteColors,
    isLight,
    playlist,
    onAddAllToPlaylist,
  ])
}
