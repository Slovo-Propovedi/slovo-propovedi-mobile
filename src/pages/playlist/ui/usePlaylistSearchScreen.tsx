import { useAction } from '@reatom/npm-react'
import { useHeaderHeight } from 'expo-router/react-navigation'
import { useEffect, useMemo } from 'react'
import { FAVORITES_PLAYLIST, type PlaylistData } from 'entities/playlist'
import { type SermonData } from 'entities/sermon'
import { getSearchPillOccupiedHeight } from '../lib/searchPillStretch'
import { useCollapsingHeader } from '../lib/useCollapsingHeader'
import { usePlaylistSearchBack } from '../lib/usePlaylistSearchBack'
import { usePlaylistSearchFilter } from '../lib/usePlaylistSearchFilter'
import { setPlaylistSearchFieldFocused } from '../model'
import { PlaylistSearchItem } from './PlaylistSearchItem'
import { buildTracksListData } from './usePlaylistNavigationOptions'
import { type PlaylistSearchScreenState } from './usePlaylistSearchScreen.types'

const NOTHING_FOUND_MESSAGE = 'Ничего не найдено'
const FAVORITES_EMPTY_MESSAGE = 'В избранном пока пусто'

/**
 * Page-level search composition: owns the debounced filter, the filtered rows
 * and the in-flow pill, and keeps the unfiltered rows for the hero actions so
 * a filter never changes what «add all to offline» would download.
 * @param sermons - Full sermon list of the opened playlist.
 * @param artwork - Playlist artwork URI, used as the row artwork fallback.
 * @param playlistCover - Playlist cover, the fallback row placeholder source.
 * @param playlistId - Playlist id, selecting the empty-state message.
 * @param onSearchFocus - Reports search button focus for page-top scroll.
 * @returns Track rows, header measurements, the empty message and the pill item.
 */
export const usePlaylistSearchScreen = (
  sermons: SermonData[],
  artwork: null | string,
  playlistCover: null | PlaylistData['cover'] | undefined,
  playlistId: string,
  onSearchFocus?: () => void,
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
  const allSermons = useMemo(() => allTracksData.map(row => row.sermon), [allTracksData])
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
      onSearchFocus={onSearchFocus}
      isSearchAvailable={sermons.length > 0}
    />
  )

  return {
    allSermons,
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
