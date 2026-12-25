import { playlistHandoffAtom } from 'entities/playlist'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { useListenNavigation } from './useListenNavigation'

const mockPush = jest.fn()
jest.mock('expo-router', () => ({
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

describe('useListenNavigation', () => {
  beforeEach(() => {
    jest.clearAllMocks()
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
    result.current.navigateToPreacherPlaylist('Вовк Андрей Александрович')

    expect(mockPush).toHaveBeenCalledTimes(1)
    expect(mockPush).toHaveBeenCalledWith({
      params: { artist: 'Вовк Андрей Александрович' },
      pathname: '/listen/preacher-playlist',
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
})
