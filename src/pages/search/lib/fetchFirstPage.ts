import {
  fetchPlaylistSearchPage,
  fetchPreacherSearchPage,
  fetchSermonSearchPage,
} from 'features/sermon-search'
import { type PlaylistData } from 'entities/playlist'
import { type PreacherItem } from 'entities/preacher'
import { type SermonData } from 'entities/sermon'
import { type GroupState } from './pagedGroup'

const FIRST_PAGE = 1

interface FirstPages {
  playlistPage: Awaited<ReturnType<typeof fetchPlaylistSearchPage>>
  preacherPage: Awaited<ReturnType<typeof fetchPreacherSearchPage>>
  sermonPage: Awaited<ReturnType<typeof fetchSermonSearchPage>>
}

/**
 * Fetches the first page of every searchable group in parallel.
 * @param query - Trimmed active search query.
 */
export const fetchFirstPage = async (query: string): Promise<FirstPages> => {
  const [sermonPage, playlistPage, preacherPage] = await Promise.all([
    fetchSermonSearchPage(query),
    fetchPlaylistSearchPage(query, FIRST_PAGE),
    fetchPreacherSearchPage(query),
  ])

  return { playlistPage, preacherPage, sermonPage }
}

/**
 * Converts the first fetched pages into the hook's per-group state.
 * @param pages - First pages of every group.
 */
export const buildFirstPageState = (
  pages: FirstPages,
): {
  playlists: GroupState<PlaylistData>
  preachers: GroupState<PreacherItem>
  sermons: GroupState<SermonData>
} => ({
  playlists: {
    hasMore:
      pages.playlistPage.playlists.length > 0 &&
      pages.playlistPage.playlists.length < pages.playlistPage.count,
    isLoading: false,
    isLoadingMore: false,
    items: pages.playlistPage.playlists,
  },
  preachers: {
    hasMore: false,
    isLoading: false,
    isLoadingMore: false,
    items: pages.preacherPage,
  },
  sermons: {
    hasMore: pages.sermonPage.nextCursor !== null,
    isLoading: false,
    isLoadingMore: false,
    items: pages.sermonPage.sermons,
  },
})
