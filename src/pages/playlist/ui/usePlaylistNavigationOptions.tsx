import { useNavigation } from 'expo-router'
import { type ReactNode, useEffect } from 'react'
import { type PlaylistData } from 'entities/playlist'
import { formatSermonReference, type SermonData } from 'entities/sermon'
import { useWideHeaderTopOffset } from 'shared/ui/layout'
import { type PlaylistCacheStatus } from '../lib/usePlaylistCacheStatus'
import { PlaylistActionsIsland } from './PlaylistActionsIsland'
import { PlaylistBackIsland } from './PlaylistBackIsland'
import { PlaylistFloatingHeader } from './PlaylistFloatingHeader'

export type TracksListData = ReturnType<typeof buildTracksListData>

// Stable renderer: the floating header row owns both islands on wide top-tab
// layouts, so the native header cells stay empty and only keep their height.
// `headerBackVisible: false` is required on the same branch: react-native-screens
// still draws its automatic back arrow when `headerLeft` renders null, and only
// `headerBackVisible === false` maps to `hideBackButton` (native stack).
const renderNoHeader = () => null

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

export const usePlaylistHeaderChrome = ({
  buildShareUrl,
  cacheStatus,
  isLight,
  onAddAllToPlaylist,
  playlist,
  title,
  tracksListData,
}: {
  buildShareUrl?: (playlist: PlaylistData) => string
  cacheStatus: PlaylistCacheStatus
  isLight: boolean
  onAddAllToPlaylist: (playlist: PlaylistData) => void
  playlist: PlaylistData
  title: string
  tracksListData: TracksListData
}): ReactNode => {
  const navigation = useNavigation()
  const floatingTop = useWideHeaderTopOffset()

  useEffect(() => {
    navigation.setOptions(
      floatingTop !== null
        ? {
            headerBackVisible: false,
            headerLeft: renderNoHeader,
            headerRight: renderNoHeader,
          }
        : {
            // Reset the wide-path override: setOptions merges, so returning to
            // the compact layout after rotation must clear the hidden back flag.
            headerBackVisible: undefined,
            headerLeft: () => <PlaylistBackIsland isLight={isLight} />,
            headerRight: () => (
              <PlaylistActionsIsland
                isLight={isLight}
                playlist={playlist}
                playlistTitle={title}
                cacheStatus={cacheStatus}
                tracksData={tracksListData}
                buildShareUrl={buildShareUrl}
                onAddAllToPlaylist={onAddAllToPlaylist}
              />
            ),
          },
    )

    return () => {
      navigation.setOptions({
        headerBackVisible: undefined,
        headerLeft: undefined,
        headerRight: undefined,
      })
    }
  }, [
    buildShareUrl,
    navigation,
    title,
    tracksListData,
    isLight,
    playlist,
    cacheStatus,
    onAddAllToPlaylist,
    floatingTop,
  ])

  if (floatingTop === null) return null

  return (
    <PlaylistFloatingHeader
      isLight={isLight}
      playlist={playlist}
      playlistTitle={title}
      cacheStatus={cacheStatus}
      tracksData={tracksListData}
      buildShareUrl={buildShareUrl}
      onAddAllToPlaylist={onAddAllToPlaylist}
    />
  )
}
