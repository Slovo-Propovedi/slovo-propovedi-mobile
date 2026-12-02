import { useHeaderHeight } from 'expo-router/react-navigation'
import { type ReactElement, useMemo } from 'react'
import { type GestureType } from 'react-native-gesture-handler'
import { type SharedValue, type useAnimatedScrollHandler } from 'react-native-reanimated'
import { FAVORITES_PLAYLIST } from 'entities/playlist'
import { type SermonData } from 'entities/sermon'
import { useCollapsingHeader } from '../lib/useCollapsingHeader'
import { usePlaylistSearchFilter } from '../lib/usePlaylistSearchFilter'
import { PlaylistSearchItem } from './PlaylistSearchItem'
import { buildTracksListData, type TracksListData } from './usePlaylistNavigationOptions'

const NOTHING_FOUND_MESSAGE = 'Ничего не найдено'
const FAVORITES_EMPTY_MESSAGE = 'В избранном пока пусто'

export interface PlaylistSearchScreenState {
  /** Full playlist rows: what the hero's offline button and menus cache. */
  allTracksData: TracksListData
  /** Downward content translation (dp) driven by the pull gesture or overscroll. */
  contentPull: SharedValue<number>
  emptyMessage?: string
  headerImageHeight: number
  /** Pan over the scrolling list that starts the pull-to-reveal at the top. */
  pullGesture: GestureType
  scrollHandler: ReturnType<typeof useAnimatedScrollHandler>
  /** In-flow pill, rendered above the hero inside the list header. */
  searchItem: ReactElement
  /** Rows the track list shows: filtered by the pill's query. */
  tracksListData: TracksListData
}

/**
 * Page-level search composition: owns the debounced filter, the filtered rows
 * and the in-flow pill, and keeps the unfiltered rows for the hero actions so
 * a filter never changes what «add all to offline» would download.
 * @param sermons - Full sermon list of the opened playlist.
 * @param artwork - Playlist artwork URI, used as the row artwork fallback.
 * @param playlistId - Playlist id, selecting the empty-state message.
 * @returns Track rows, header measurements, the empty message and the pill item.
 */
export const usePlaylistSearchScreen = (
  sermons: SermonData[],
  artwork: null | string,
  playlistId: string,
): PlaylistSearchScreenState => {
  const { filteredSermons, isFilterActive, isQueryEmpty } = usePlaylistSearchFilter(sermons)
  const { contentPull, headerImageHeight, isSearchVisible, pullGesture, scrollHandler, scrollY } =
    useCollapsingHeader()
  // The list content starts under the transparent native header (the islands'
  // home), so the revealed pill must include that height to emerge below it.
  const headerHeight = useHeaderHeight()

  const allTracksData = useMemo(() => buildTracksListData(sermons, artwork), [sermons, artwork])
  const tracksListData = useMemo(
    () => buildTracksListData(filteredSermons, artwork),
    [filteredSermons, artwork],
  )
  const emptyMessage = isFilterActive
    ? NOTHING_FOUND_MESSAGE
    : playlistId === FAVORITES_PLAYLIST.id
      ? FAVORITES_EMPTY_MESSAGE
      : undefined
  const searchItem = (
    <PlaylistSearchItem
      scrollY={scrollY}
      isPinned={!isQueryEmpty}
      headerHeight={headerHeight}
      isVisible={isSearchVisible}
    />
  )

  return {
    allTracksData,
    contentPull,
    emptyMessage,
    headerImageHeight,
    pullGesture,
    scrollHandler,
    searchItem,
    tracksListData,
  }
}
