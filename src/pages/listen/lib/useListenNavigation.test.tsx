import { playlistHandoffAtom } from 'entities/playlist'
import { preacherHandoffAtom } from 'entities/preacher'
import { dynamicSectionsAtom, type SectionData } from 'entities/section'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { useListenNavigation } from './useListenNavigation'

const LISTEN_PLAYLIST_PATHNAME = '/listen/playlist'
const ARTIST = 'Вовк Андрей Александрович'
const PREACHER_ID = 'preacher-uuid'
const PREACHER_PLAYLIST_PATH = '/listen/preacher-playlist'
const mockPush = jest.fn()
let mockPathname = LISTEN_PLAYLIST_PATHNAME
jest.mock('expo-router', () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({ push: mockPush }),
}))

const mockPlaylist = {
  artwork: 'https://example.com/artwork.jpg',
  id: '1',
  sermons: [
    { artist: 'Пастор', artwork: null, audioUrl: 'https://cdn/1.mp3', id: 's1', title: 'Первая' },
  ],
  title: 'Test Playlist',
}

const makeSection = (playlist: typeof mockPlaylist): SectionData => ({
  id: 'section-1',
  itemsSize: 'small',
  playlists: [playlist],
  title: 'Раздел',
  transform: 'short',
})

describe('useListenNavigation', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockPathname = LISTEN_PLAYLIST_PATHNAME
  })

  test('navigateToPlaylist calls router.push with correct pathname', async () => {
    const { result } = await renderHookWithProviders(() => useListenNavigation())
    result.current.navigateToPlaylist(mockPlaylist)

    expect(mockPush).toHaveBeenCalledTimes(1)
    expect(mockPush).toHaveBeenCalledWith(expect.objectContaining({ pathname: '/listen/playlist' }))
  })

  test('navigateToPlaylist passes only the playlist id in params', async () => {
    const { result } = await renderHookWithProviders(() => useListenNavigation())
    result.current.navigateToPlaylist(mockPlaylist)

    const calledWith = mockPush.mock.calls[0][0]
    expect(calledWith.params.playlist).toBe(mockPlaylist.id)
  })

  test('navigateToPlaylist hands the full playlist to the detail screen', async () => {
    const { ctx, result } = await renderHookWithProviders(() => useListenNavigation())
    result.current.navigateToPlaylist(mockPlaylist)

    expect(ctx.get(playlistHandoffAtom)[mockPlaylist.id]).toBe(mockPlaylist)
  })

  test('navigateToPlaylistList calls router.push with correct pathname', async () => {
    const { result } = await renderHookWithProviders(() => useListenNavigation())
    result.current.navigateToPlaylistList('section-123')

    expect(mockPush).toHaveBeenCalledTimes(1)
    expect(mockPush).toHaveBeenCalledWith(
      expect.objectContaining({ pathname: '/listen/playlist-list' }),
    )
  })

  test('navigateToPlaylistList passes only the sectionId', async () => {
    const { result } = await renderHookWithProviders(() => useListenNavigation())
    result.current.navigateToPlaylistList('section-42')

    const calledWith = mockPush.mock.calls[0][0]
    expect(calledWith.params.sectionId).toBe('section-42')
    expect(calledWith.params.title).toBeUndefined()
  })

  test('ignores a rapid second playlist navigation (double-tap)', async () => {
    const { result } = await renderHookWithProviders(() => useListenNavigation())

    result.current.navigateToPlaylist(mockPlaylist)
    result.current.navigateToPlaylist(mockPlaylist)

    expect(mockPush).toHaveBeenCalledTimes(1)
  })

  test('navigateToPreacherPlaylist opens the preacher playlist page with the artist', async () => {
    const { result } = await renderHookWithProviders(() => useListenNavigation())
    result.current.navigateToPreacherPlaylist({ artist: ARTIST })

    expect(mockPush).toHaveBeenCalledTimes(1)
    expect(mockPush).toHaveBeenCalledWith({
      params: { artist: ARTIST },
      pathname: PREACHER_PLAYLIST_PATH,
    })
  })

  test('navigateToPreacherPlaylist opens the preacher playlist page with the preacher id', async () => {
    const { result } = await renderHookWithProviders(() => useListenNavigation())
    result.current.navigateToPreacherPlaylist({ preacher: PREACHER_ID })

    expect(mockPush).toHaveBeenCalledTimes(1)
    expect(mockPush).toHaveBeenCalledWith({
      params: { preacher: PREACHER_ID },
      pathname: PREACHER_PLAYLIST_PATH,
    })
  })

  test('navigateToPreacherPlaylist remembers the handed-off preacher identity', async () => {
    const identity = { avatar: 'https://example.com/avatar.png', id: PREACHER_ID, name: 'Иван' }
    const { ctx, result } = await renderHookWithProviders(() => useListenNavigation())

    result.current.navigateToPreacherPlaylist({ identity, preacher: identity.id })

    expect(ctx.get(preacherHandoffAtom)[identity.id]).toEqual(identity)
    expect(mockPush).toHaveBeenCalledWith({
      params: { preacher: identity.id },
      pathname: PREACHER_PLAYLIST_PATH,
    })
  })

  test('navigateToPreacherPlaylist keeps route params clean for an artist identity handoff', async () => {
    const identity = { avatar: null, id: 'p-1', name: 'Иван' }
    const { ctx, result } = await renderHookWithProviders(() => useListenNavigation())

    result.current.navigateToPreacherPlaylist({ artist: 'Иван', identity })

    expect(ctx.get(preacherHandoffAtom)['p-1']).toEqual(identity)
    expect(mockPush).toHaveBeenCalledWith({
      params: { artist: 'Иван' },
      pathname: PREACHER_PLAYLIST_PATH,
    })
  })

  test('navigateToPlaylistPreachers opens the playlist preachers page with the playlist id', async () => {
    const { result } = await renderHookWithProviders(() => useListenNavigation())
    result.current.navigateToPlaylistPreachers('pl-1')

    expect(mockPush).toHaveBeenCalledTimes(1)
    expect(mockPush).toHaveBeenCalledWith({
      params: { playlist: 'pl-1' },
      pathname: '/listen/playlist-preachers',
    })
  })

  test('navigateToPlaylistPreachers hands off the playlist passed by the caller', async () => {
    const { ctx, result } = await renderHookWithProviders(() => useListenNavigation())
    result.current.navigateToPlaylistPreachers(mockPlaylist)

    expect(ctx.get(playlistHandoffAtom)[mockPlaylist.id]).toBe(mockPlaylist)
    expect(mockPush).toHaveBeenCalledWith({
      params: { playlist: mockPlaylist.id },
      pathname: '/listen/playlist-preachers',
    })
  })

  test('navigateToPlaylistPreachers hands off the playlist known from the sections atom', async () => {
    const { ctx, result } = await renderHookWithProviders(() => useListenNavigation())
    dynamicSectionsAtom(ctx, [makeSection(mockPlaylist)])

    result.current.navigateToPlaylistPreachers(mockPlaylist.id)

    expect(ctx.get(playlistHandoffAtom)[mockPlaylist.id]).toEqual(mockPlaylist)
  })

  test('navigateToPlaylistPreachers keeps the search stack mirror route when opened from search', async () => {
    mockPathname = '/search/playlist'
    const { result } = await renderHookWithProviders(() => useListenNavigation())

    result.current.navigateToPlaylistPreachers('pl-1')

    expect(mockPush).toHaveBeenCalledWith({
      params: { playlist: 'pl-1' },
      pathname: '/search/playlist-preachers',
    })
  })
})
