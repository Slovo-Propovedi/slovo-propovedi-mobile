import { useAction } from '@reatom/npm-react'
import { useHeaderHeight } from 'expo-router/react-navigation'
import { type ReactElement, useEffect, useMemo } from 'react'
import { type GestureType } from 'react-native-gesture-handler'
import { type SharedValue, type useAnimatedScrollHandler } from 'react-native-reanimated'
import { FAVORITES_PLAYLIST, type PlaylistData } from 'entities/playlist'
import { type SermonData } from 'entities/sermon'
import { getSearchPillOccupiedHeight } from '../lib/searchPillStretch'
import { useCollapsingHeader } from '../lib/useCollapsingHeader'
import { usePlaylistSearchBack } from '../lib/usePlaylistSearchBack'
import { usePlaylistSearchFilter } from '../lib/usePlaylistSearchFilter'
import { setPlaylistSearchFieldFocused } from '../model'
import { PlaylistSearchItem } from './PlaylistSearchItem'
import { buildTracksListData, type TracksListData } from './usePlaylistNavigationOptions'

const NOTHING_FOUND_MESSAGE = 'Ничего не найдено'
const FAVORITES_EMPTY_MESSAGE = 'В избранном пока пусто'

export interface PlaylistSearchScreenState {
  /** Full playlist rows: what the hero's offline button and menus cache. */
  allTracksData: TracksListData
  /** Downward header translation driven by the pull gesture. */
  contentPull: SharedValue<number>
  emptyMessage?: string
  headerImageHeight: number
  /** Pan over the scrolling list that starts the pull-to-reveal at the top. */
  pullGesture: GestureType
  /** Cropped cover top reserve: the full pill occupied height. */
  reserveHeight: number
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
 * @param playlistCover - Playlist cover, the fallback row placeholder source.
 * @param playlistId - Playlist id, selecting the empty-state message.
 * @returns Track rows, header measurements, the empty message and the pill item.
 */
export const usePlaylistSearchScreen = (
  sermons: SermonData[],
  artwork: null | string,
  playlistCover: null | PlaylistData['cover'] | undefined,
  playlistId: string,
): PlaylistSearchScreenState => {
  const { filteredSermons, isFilterActive, isQueryEmpty } = usePlaylistSearchFilter(sermons)
  // The list content starts under the transparent native header (the islands'
  // home), so the revealed pill must include that height to emerge below it.
  const headerHeight = useHeaderHeight()
  // One source for the reserve and the pill geometry: the full height the field
  // occupies at its final position. The cover reserves exactly this much above
  // its edge, so a full pull fits the whole field over cover artwork.
  const reserveHeight = getSearchPillOccupiedHeight(headerHeight)
  const {
    closeSearch,
    contentPull,
    headerImageHeight,
    isSearchVisible,
    openSearch,
    pullGesture,
    revealHeight,
    scrollHandler,
    scrollY,
  } = useCollapsingHeader(reserveHeight, sermons.length === 0)
  // The pill owns the D-pad Back layer only while open: it joins the stack after
  // the list's layer, so Back closes the search before it can leave the list.
  usePlaylistSearchBack(isSearchVisible, closeSearch)
  const resetSearchFieldFocus = useAction(setPlaylistSearchFieldFocused)

  // React Navigation can keep a playlist screen mounted and frozen; a stale
  // focus flag would keep the keyboard-lift suppression claimed on the next
  // screen, so both mount and unmount start from no focus.
  useEffect(() => {
    resetSearchFieldFocus(false)

    return () => {
      resetSearchFieldFocus(false)
    }
  }, [resetSearchFieldFocus])

  const allTracksData = useMemo(
    () => buildTracksListData(sermons, artwork, playlistCover),
    [sermons, artwork, playlistCover],
  )
  // An empty query returns the very same array, so reuse the full row set
  // instead of mapping every sermon a second time on each open.
  const tracksListData = useMemo(
    () =>
      filteredSermons === sermons
        ? allTracksData
        : buildTracksListData(filteredSermons, artwork, playlistCover),
    [allTracksData, artwork, filteredSermons, playlistCover, sermons],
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
      onOpenSearch={openSearch}
      headerHeight={headerHeight}
      isVisible={isSearchVisible}
      onCloseSearch={closeSearch}
      revealHeight={revealHeight}
      isSearchAvailable={sermons.length > 0}
    />
  )

  return {
    allTracksData,
    contentPull,
    emptyMessage,
    headerImageHeight,
    pullGesture,
    reserveHeight,
    scrollHandler,
    searchItem,
    tracksListData,
  }
}
